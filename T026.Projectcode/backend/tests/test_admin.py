"""Comprehensive tests for Admin Access, Overview, Users, Items, Claims, Insights, and Logs.

Verifies:
- Every /api/admin/* route returns 401 (no token), 403 (normal user), 200 (admin)
- GET /api/me/role returns correct role status
- Blocked users cannot create item reports or submit claims (403)
- Hidden items are hidden from other users and excluded from matching
- Admin safety rules (cannot self-block, cannot decide own claim, required claim reason, audit logs)
- Claim proofs only returned on the individual claim detail endpoint
"""

from contextlib import contextmanager
from copy import deepcopy
from datetime import datetime, timezone
import time
import uuid

import jwt

from app.core import security as security_mod
from app.api import items as items_api_mod
from app.api import matching as matching_api_mod
from app.database import connection as conn_mod
from app.services import admin_service as admin_service_mod
from app.services import hybrid_matching as hybrid_mod
from app.services import verification_service as verif_mod

TEST_JWT_SECRET = "test-jwt-secret-for-pytest"

ADMIN_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
USER_ID = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"
BLOCKED_USER_ID = "cccccccc-cccc-cccc-cccc-cccccccccccc"
FINDER_ID = "dddddddd-dddd-dddd-dddd-dddddddddddd"

ITEM_LOST_ID = "11111111-1111-1111-1111-111111111111"
ITEM_FOUND_ID = "22222222-2222-2222-2222-222222222222"
ITEM_HIDDEN_ID = "33333333-3333-3333-3333-333333333333"
MATCH_ID = "44444444-4444-4444-4444-444444444444"
CLAIM_ID = "55555555-5555-5555-5555-555555555555"
ADMIN_OWN_CLAIM_ID = "66666666-6666-6666-6666-666666666666"


def _token(sub: str, email: str = "user@example.com") -> str:
    return jwt.encode(
        {
            "sub": sub,
            "email": email,
            "aud": "authenticated",
            "exp": int(time.time()) + 3600,
        },
        TEST_JWT_SECRET,
        algorithm="HS256",
    )


def _auth(sub: str, email: str = "user@example.com") -> dict[str, str]:
    return {"Authorization": f"Bearer {_token(sub, email)}"}


class _FakeResult:
    def __init__(self, data):
        self.data = data
        self.count = len(data) if isinstance(data, list) else (1 if data else 0)


class _FakeQuery:
    def __init__(self, tables: dict[str, list[dict]], table_name: str):
        self._tables = tables
        self._table_name = table_name
        self._op = "select"
        self._payload = None
        self._filters: list = []
        self._or_expr: str | None = None
        self._order_field: str | None = None
        self._order_desc: bool = False
        self._single = False

    def select(self, *_args, **_kwargs):
        self._op = "select"
        return self

    def insert(self, payload):
        self._op = "insert"
        self._payload = payload
        return self

    def update(self, payload):
        self._op = "update"
        self._payload = payload
        return self

    def upsert(self, payload, **_kwargs):
        self._op = "upsert"
        self._payload = payload
        return self

    def eq(self, col: str, val):
        self._filters.append(lambda row: row.get(col) == val)
        return self

    def in_(self, col: str, vals: list):
        val_set = set(vals)
        self._filters.append(lambda row: row.get(col) in val_set)
        return self

    def or_(self, expr: str):
        self._or_expr = expr
        return self

    def order(self, col: str, desc: bool = False):
        self._order_field = col
        self._order_desc = desc
        return self

    def maybe_single(self):
        self._single = True
        return self

    def _matches_or(self, row: dict) -> bool:
        if not self._or_expr:
            return True
        # Support `col.eq.val,col2.eq.val2` and `col.in.(a,b),col2.in.(a,b)`
        parts = []
        buf = ""
        depth = 0
        for ch in self._or_expr:
            if ch == "(":
                depth += 1
            elif ch == ")":
                depth = max(0, depth - 1)
            if ch == "," and depth == 0:
                parts.append(buf)
                buf = ""
            else:
                buf += ch
        if buf:
            parts.append(buf)

        for cond in parts:
            if ".eq." in cond:
                col, val = cond.split(".eq.", 1)
                if str(row.get(col)) == val:
                    return True
            elif ".in.(" in cond and cond.endswith(")"):
                col, raw_vals = cond.split(".in.(", 1)
                vals = {v.strip() for v in raw_vals[:-1].split(",") if v.strip()}
                if str(row.get(col)) in vals:
                    return True
        return False

    def execute(self):
        rows = self._tables.setdefault(self._table_name, [])
        if self._op == "insert":
            items_to_add = self._payload if isinstance(self._payload, list) else [self._payload]
            inserted = []
            now_iso = datetime.now(timezone.utc).isoformat()
            for raw in items_to_add:
                rec = deepcopy(raw)
                rec.setdefault("id", str(uuid.uuid4()))
                rec.setdefault("created_at", now_iso)
                rec.setdefault("updated_at", now_iso)
                if self._table_name == "items":
                    rec.setdefault("status", "ACTIVE")
                    rec.setdefault("is_hidden", False)
                if self._table_name == "profiles":
                    rec.setdefault("is_blocked", False)
                rows.append(rec)
                inserted.append(deepcopy(rec))
            return _FakeResult(inserted)

        if self._op == "update":
            updated = []
            for row in rows:
                if all(f(row) for f in self._filters) and self._matches_or(row):
                    row.update(deepcopy(self._payload))
                    row["updated_at"] = datetime.now(timezone.utc).isoformat()
                    updated.append(deepcopy(row))
            return _FakeResult(updated)

        if self._op == "upsert":
            items_to_up = self._payload if isinstance(self._payload, list) else [self._payload]
            out = []
            for raw in items_to_up:
                rec = deepcopy(raw)
                rec.setdefault("id", str(uuid.uuid4()))
                rec.setdefault("created_at", datetime.now(timezone.utc).isoformat())
                rows.append(rec)
                out.append(deepcopy(rec))
            return _FakeResult(out)

        matched = [
            deepcopy(row)
            for row in rows
            if all(f(row) for f in self._filters) and self._matches_or(row)
        ]
        if self._order_field:
            matched.sort(
                key=lambda r: str(r.get(self._order_field) or ""),
                reverse=self._order_desc,
            )
        if self._single:
            return _FakeResult(matched[0] if matched else None)
        return _FakeResult(matched)


class FakeSupabaseClient:
    def __init__(self):
        now = datetime.now(timezone.utc).isoformat()
        self.tables: dict[str, list[dict]] = {
            "admins": [{"user_id": ADMIN_ID, "created_at": now}],
            "profiles": [
                {
                    "id": ADMIN_ID,
                    "full_name": "Admin User",
                    "email": "admin@example.com",
                    "phone": None,
                    "is_blocked": False,
                    "blocked_reason": None,
                    "blocked_at": None,
                    "last_active_at": now,
                    "created_at": now,
                },
                {
                    "id": USER_ID,
                    "full_name": "Normal User",
                    "email": "user@example.com",
                    "phone": None,
                    "is_blocked": False,
                    "blocked_reason": None,
                    "blocked_at": None,
                    "last_active_at": now,
                    "created_at": now,
                },
                {
                    "id": BLOCKED_USER_ID,
                    "full_name": "Blocked User",
                    "email": "blocked@example.com",
                    "phone": None,
                    "is_blocked": True,
                    "blocked_reason": "Spam reports",
                    "blocked_at": now,
                    "last_active_at": now,
                    "created_at": now,
                },
                {
                    "id": FINDER_ID,
                    "full_name": "Helpful Finder",
                    "email": "finder@example.com",
                    "phone": None,
                    "is_blocked": False,
                    "blocked_reason": None,
                    "blocked_at": None,
                    "last_active_at": now,
                    "created_at": now,
                },
            ],
            "items": [
                {
                    "id": ITEM_LOST_ID,
                    "user_id": USER_ID,
                    "report_type": "LOST",
                    "item_name": "Parker Pen",
                    "category": "Accessories",
                    "description": "Golden Parker pen lost near A block",
                    "location": "A Block",
                    "date_reported": "2026-12-20",
                    "image_url": None,
                    "status": "ACTIVE",
                    "is_hidden": False,
                    "hidden_reason": None,
                    "hidden_at": None,
                    "created_at": now,
                    "updated_at": now,
                },
                {
                    "id": ITEM_FOUND_ID,
                    "user_id": FINDER_ID,
                    "report_type": "FOUND",
                    "item_name": "Golden Parker Pen",
                    "category": "Accessories",
                    "description": "Found golden Parker pen on ground floor",
                    "location": "A Block",
                    "date_reported": "2026-12-20",
                    "image_url": None,
                    "status": "ACTIVE",
                    "is_hidden": False,
                    "hidden_reason": None,
                    "hidden_at": None,
                    "created_at": now,
                    "updated_at": now,
                },
                {
                    "id": ITEM_HIDDEN_ID,
                    "user_id": FINDER_ID,
                    "report_type": "FOUND",
                    "item_name": "Hidden Spam Item",
                    "category": "Other",
                    "description": "Hidden spam report that should not appear",
                    "location": "A Block",
                    "date_reported": "2026-12-20",
                    "image_url": None,
                    "status": "ACTIVE",
                    "is_hidden": True,
                    "hidden_reason": "Spam",
                    "hidden_at": now,
                    "created_at": now,
                    "updated_at": now,
                },
            ],
            "matches": [
                {
                    "id": MATCH_ID,
                    "lost_item_id": ITEM_LOST_ID,
                    "found_item_id": ITEM_FOUND_ID,
                    "image_similarity": 0.0,
                    "text_similarity": 91.5,
                    "location_similarity": 100.0,
                    "date_similarity": 100.0,
                    "final_score": 82.0,
                    "match_status": "POTENTIAL",
                    "created_at": now,
                }
            ],
            "claims": [
                {
                    "id": CLAIM_ID,
                    "item_id": ITEM_FOUND_ID,
                    "claimant_id": USER_ID,
                    "verification_details": "Engraved initials KK on cap",
                    "status": "PENDING",
                    "created_at": now,
                    "reviewed_at": None,
                },
                {
                    "id": ADMIN_OWN_CLAIM_ID,
                    "item_id": ITEM_FOUND_ID,
                    "claimant_id": ADMIN_ID,
                    "verification_details": "Admin personal claim",
                    "status": "PENDING",
                    "created_at": now,
                    "reviewed_at": None,
                },
            ],
            "notifications": [],
            "admin_logs": [],
        }

    def table(self, name: str):
        return _FakeQuery(self.tables, name)


@contextmanager
def _with_fake_supabase():
    fake = FakeSupabaseClient()
    modules = [
        conn_mod,
        security_mod,
        admin_service_mod,
        items_api_mod,
        verif_mod,
        hybrid_mod,
        matching_api_mod,
    ]
    originals = [(m, getattr(m, "get_supabase_admin_client")) for m in modules]
    for m in modules:
        setattr(m, "get_supabase_admin_client", lambda: fake)
    try:
        yield fake
    finally:
        for m, orig in originals:
            setattr(m, "get_supabase_admin_client", orig)


# --- Tests -------------------------------------------------------------------


def test_me_role_requires_auth_and_identifies_admin(client):
    with _with_fake_supabase():
        assert client.get("/api/me/role").status_code == 401

        res_user = client.get("/api/me/role", headers=_auth(USER_ID))
        assert res_user.status_code == 200
        assert res_user.json()["is_admin"] is False

        res_admin = client.get("/api/me/role", headers=_auth(ADMIN_ID, "admin@example.com"))
        assert res_admin.status_code == 200
        assert res_admin.json()["is_admin"] is True


def test_all_admin_routes_enforce_401_403_200(client):
    admin_gets = [
        "/api/admin/overview",
        "/api/admin/users",
        f"/api/admin/users/{USER_ID}",
        "/api/admin/items",
        "/api/admin/claims",
        f"/api/admin/claims/{CLAIM_ID}",
        "/api/admin/insights",
        "/api/admin/logs",
    ]
    admin_patches = [
        (f"/api/admin/users/{USER_ID}/block", {"reason": "test"}),
        (f"/api/admin/users/{USER_ID}/unblock", {"reason": "test"}),
        (f"/api/admin/items/{ITEM_LOST_ID}/hide", {"reason": "test"}),
        (f"/api/admin/items/{ITEM_LOST_ID}/restore", {"reason": "test"}),
        (f"/api/admin/claims/{CLAIM_ID}/approve", {"reason": "verified"}),
        (f"/api/admin/claims/{CLAIM_ID}/reject", {"reason": "mismatch"}),
    ]

    with _with_fake_supabase():
        user_hdr = _auth(USER_ID)
        admin_hdr = _auth(ADMIN_ID, "admin@example.com")

        for path in admin_gets:
            assert client.get(path).status_code == 401, f"GET {path} should require auth"
            assert client.get(path, headers=user_hdr).status_code == 403, f"GET {path} should reject non-admin"
            assert client.get(path, headers=admin_hdr).status_code == 200, f"GET {path} should allow admin"

        for path, body in admin_patches:
            assert client.patch(path, json=body).status_code == 401, f"PATCH {path} should require auth"
            assert client.patch(path, json=body, headers=user_hdr).status_code == 403, f"PATCH {path} should reject non-admin"

        # Verify PATCH 200 for admin moderation endpoints
        assert client.patch(
            f"/api/admin/users/{USER_ID}/block", json={"reason": "test"}, headers=admin_hdr
        ).status_code == 200
        assert client.patch(
            f"/api/admin/users/{USER_ID}/unblock", json={"reason": "cleared"}, headers=admin_hdr
        ).status_code == 200
        assert client.patch(
            f"/api/admin/items/{ITEM_LOST_ID}/hide", json={"reason": "spam"}, headers=admin_hdr
        ).status_code == 200
        assert client.patch(
            f"/api/admin/items/{ITEM_LOST_ID}/restore", json={"reason": "ok"}, headers=admin_hdr
        ).status_code == 200
        assert client.patch(
            f"/api/admin/claims/{CLAIM_ID}/approve", json={"reason": "Verified initials"}, headers=admin_hdr
        ).status_code == 200
        assert client.patch(
            f"/api/admin/claims/{CLAIM_ID}/reject", json={"reason": "Re-checking"}, headers=admin_hdr
        ).status_code == 200


def test_blocked_user_cannot_report_or_claim(client):
    with _with_fake_supabase():
        blocked_hdr = _auth(BLOCKED_USER_ID, "blocked@example.com")

        res_item = client.post(
            "/api/items",
            json={
                "report_type": "LOST",
                "item_name": "Wallet",
                "category": "Personal Items",
                "description": "Black leather wallet lost near cafeteria.",
                "location": "Cafeteria",
                "date_reported": "2026-12-20",
            },
            headers=blocked_hdr,
        )
        assert res_item.status_code == 403

        res_claim = client.post(
            "/api/claims",
            json={"item_id": ITEM_FOUND_ID, "verification_details": "My black wallet"},
            headers=blocked_hdr,
        )
        assert res_claim.status_code == 403


def test_hidden_items_excluded_for_users_and_matching(client):
    with _with_fake_supabase():
        other_user_hdr = _auth(USER_ID)
        assert client.get(f"/api/items/{ITEM_HIDDEN_ID}", headers=other_user_hdr).status_code == 404

        # Community feed returns other accounts' non-hidden items with uploader name, never hidden ones
        feed_res = client.get("/api/items", headers=other_user_hdr)
        assert feed_res.status_code == 200
        feed_items = feed_res.json()
        feed_ids = {item["id"] for item in feed_items}
        assert ITEM_FOUND_ID in feed_ids
        assert ITEM_HIDDEN_ID not in feed_ids
        finder_item = next(item for item in feed_items if item["id"] == ITEM_FOUND_ID)
        assert finder_item["reporter_name"] == "Helpful Finder"

        # Cannot submit a claim on a hidden item
        assert (
            client.post(
                "/api/claims",
                json={"item_id": ITEM_HIDDEN_ID, "verification_details": "Proof text"},
                headers=other_user_hdr,
            ).status_code
            == 404
        )

        # Matching skips hidden items (ITEM_HIDDEN_ID should never appear in comparisons)
        matches = hybrid_mod.find_and_store_matches(ITEM_LOST_ID)
        compared_found_ids = {m["found_item_id"] for m in matches}
        assert ITEM_HIDDEN_ID not in compared_found_ids
        assert hybrid_mod.find_and_store_matches(ITEM_HIDDEN_ID) == []


def test_admin_safety_rules_and_audit_logging(client):
    with _with_fake_supabase() as fake:
        admin_hdr = _auth(ADMIN_ID, "admin@example.com")

        # Cannot self-block
        assert (
            client.patch(
                f"/api/admin/users/{ADMIN_ID}/block",
                json={"reason": "oops"},
                headers=admin_hdr,
            ).status_code
            == 403
        )

        # Cannot decide a claim admin is part of
        assert (
            client.patch(
                f"/api/admin/claims/{ADMIN_OWN_CLAIM_ID}/approve",
                json={"reason": "conflict"},
                headers=admin_hdr,
            ).status_code
            == 403
        )

        # Claim decision requires non-empty reason
        assert (
            client.patch(
                f"/api/admin/claims/{CLAIM_ID}/approve",
                json={"reason": "   "},
                headers=admin_hdr,
            ).status_code
            == 400
        )

        # Claim proof is omitted from list and user details, shown only on claim detail page
        claims_list = client.get("/api/admin/claims", headers=admin_hdr).json()
        assert len(claims_list) >= 1
        assert "verification_details" not in claims_list[0]

        user_detail = client.get(f"/api/admin/users/{USER_ID}", headers=admin_hdr).json()
        assert len(user_detail["claims"]) >= 1
        assert "verification_details" not in user_detail["claims"][0]

        claim_detail = client.get(f"/api/admin/claims/{CLAIM_ID}", headers=admin_hdr).json()
        assert claim_detail["verification_details"] == "Engraved initials KK on cap"

        # Approve claim reuses verification workflow -> updates item RECOVERED + creates notification
        approved = client.patch(
            f"/api/admin/claims/{CLAIM_ID}/approve",
            json={"reason": "Initials matched photo"},
            headers=admin_hdr,
        )
        assert approved.status_code == 200
        assert approved.json()["status"] == "APPROVED"
        found_item = next(i for i in fake.tables["items"] if i["id"] == ITEM_FOUND_ID)
        assert found_item["status"] == "RECOVERED"
        assert len(fake.tables["notifications"]) >= 1

        # Audit logs recorded VIEW_USER_DETAILS and APPROVE_CLAIM
        actions = [l["action"] for l in fake.tables["admin_logs"]]
        assert "VIEW_USER_DETAILS" in actions
        assert "APPROVE_CLAIM" in actions
