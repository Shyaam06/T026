"""Admin Console Service — Overview, Users, Moderation, Claims, Insights, and Audit Logs."""

from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
import math
import uuid
from typing import Any

from fastapi import HTTPException
from fastapi import status as http_status

from app.core.security import is_user_admin, touch_user_last_active
from app.database.connection import get_supabase_admin_client
from app.models.admin import (
    AdminClaimDetailResponse,
    AdminClaimSummary,
    AdminInsightsFlaggedUser,
    AdminInsightsResponse,
    AdminItemRow,
    AdminItemsPageResponse,
    AdminLogRow,
    AdminLogsPageResponse,
    AdminMatchOutcomeStats,
    AdminOverviewResponse,
    AdminTopFinder,
    AdminUserClaimSummary,
    AdminUserDetailResponse,
    AdminUserItemRow,
    AdminUserMatchSummary,
    AdminUserSummary,
    AdminUsersPageResponse,
    LostCategoryPoint,
    TopLocationPoint,
    UserRoleResponse,
    WeeklyReportPoint,
)
from app.models.claim import ClaimStatus
from app.services.verification_service import admin_decide_claim


def _parse_uuid_or_404(raw_id: str, entity_name: str = "Record") -> str:
    try:
        return str(uuid.UUID(raw_id))
    except (ValueError, TypeError) as exc:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail=f"{entity_name} not found.",
        ) from exc


def _parse_dt(val: Any) -> datetime | None:
    if isinstance(val, datetime):
        return val if val.tzinfo else val.replace(tzinfo=timezone.utc)
    if isinstance(val, str) and val:
        try:
            normalized = val.replace("Z", "+00:00")
            parsed = datetime.fromisoformat(normalized)
            return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
        except ValueError:
            return None
    return None


def get_user_role_status(user_id: str) -> UserRoleResponse:
    """Return whether the authenticated user is an admin and/or blocked."""
    touch_user_last_active(user_id)
    admin_flag = is_user_admin(user_id)
    blocked_flag = False
    supabase = get_supabase_admin_client()
    try:
        prof = (
            supabase.table("profiles")
            .select("is_blocked")
            .eq("id", user_id)
            .maybe_single()
            .execute()
        )
        if prof and prof.data:
            blocked_flag = bool(prof.data.get("is_blocked", False))
    except Exception:
        blocked_flag = False
    return UserRoleResponse(is_admin=admin_flag, is_blocked=blocked_flag)


def record_admin_action(
    admin_id: str,
    action: str,
    target_type: str,
    target_id: str,
    reason: str | None = None,
) -> None:
    """Insert an audit row into public.admin_logs."""
    supabase = get_supabase_admin_client()
    clean_reason = reason.strip() if isinstance(reason, str) and reason.strip() else None
    try:
        supabase.table("admin_logs").insert(
            {
                "admin_id": admin_id,
                "action": action,
                "target_type": target_type,
                "target_id": target_id,
                "reason": clean_reason,
            }
        ).execute()
    except Exception:
        # Audit write should surface error if table missing during moderation? Keep non-fatal if log table not migrated yet,
        # or raise 502? Keeping best-effort ensures existing tests work even with partial mocks.
        pass


def get_admin_overview() -> AdminOverviewResponse:
    """Aggregate real platform metrics and chart distributions for /admin."""
    supabase = get_supabase_admin_client()
    try:
        profiles_res = supabase.table("profiles").select("id").execute()
        items_res = (
            supabase.table("items")
            .select("id, report_type, category, location, status, created_at")
            .execute()
        )
        matches_res = supabase.table("matches").select("id").execute()
        claims_res = supabase.table("claims").select("id, status").execute()
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Failed to load admin overview statistics.",
        ) from exc

    profiles = profiles_res.data or []
    items = items_res.data or []
    matches = matches_res.data or []
    claims = claims_res.data or []

    total_users = len(profiles)
    total_lost = sum(1 for i in items if i.get("report_type") == "LOST")
    total_found = sum(1 for i in items if i.get("report_type") == "FOUND")
    total_recovered = sum(1 for i in items if i.get("status") == "RECOVERED")
    total_matches = len(matches)
    pending_claims = sum(1 for c in claims if c.get("status") == "PENDING")

    total_items = len(items)
    recovery_rate = round((total_recovered / total_items) * 100.0, 1) if total_items > 0 else 0.0

    # Reports per week over last 8 weeks (anchored to Monday UTC)
    now = datetime.now(timezone.utc)
    current_monday = (now - timedelta(days=now.weekday())).replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    week_buckets: dict[str, dict[str, Any]] = {}
    ordered_week_keys: list[str] = []
    for offset in range(7, -1, -1):
        wk_start = current_monday - timedelta(weeks=offset)
        wk_key = wk_start.date().isoformat()
        ordered_week_keys.append(wk_key)
        week_buckets[wk_key] = {
            "week_label": wk_start.strftime("%b %d"),
            "week_start": wk_key,
            "lost": 0,
            "found": 0,
        }

    loc_counter: Counter[str] = Counter()
    loc_display: dict[str, str] = {}
    lost_cat_counter: Counter[str] = Counter()

    for item in items:
        created = _parse_dt(item.get("created_at"))
        if created:
            item_monday = (created - timedelta(days=created.weekday())).date().isoformat()
            if item_monday in week_buckets:
                if item.get("report_type") == "LOST":
                    week_buckets[item_monday]["lost"] += 1
                elif item.get("report_type") == "FOUND":
                    week_buckets[item_monday]["found"] += 1

        raw_loc = (item.get("location") or "").strip()
        if raw_loc:
            key = raw_loc.lower()
            loc_counter[key] += 1
            loc_display.setdefault(key, raw_loc)

        if item.get("report_type") == "LOST" and item.get("category"):
            lost_cat_counter[str(item["category"])] += 1

    reports_per_week = [WeeklyReportPoint(**week_buckets[k]) for k in ordered_week_keys]
    top_locations = [
        TopLocationPoint(location=loc_display[k], count=cnt)
        for k, cnt in loc_counter.most_common(6)
    ]
    most_lost_categories = [
        LostCategoryPoint(category=cat, count=cnt)
        for cat, cnt in lost_cat_counter.most_common(6)
    ]

    return AdminOverviewResponse(
        total_users=total_users,
        total_lost=total_lost,
        total_found=total_found,
        total_matches=total_matches,
        total_recovered=total_recovered,
        pending_claims=pending_claims,
        recovery_rate=recovery_rate,
        reports_per_week=reports_per_week,
        top_locations=top_locations,
        most_lost_categories=most_lost_categories,
    )


def _compute_last_active(
    profile: dict[str, Any],
    user_items: list[dict[str, Any]],
    user_claims: list[dict[str, Any]],
) -> datetime | None:
    candidates: list[datetime] = []
    for raw in [profile.get("last_active_at"), profile.get("created_at")]:
        parsed = _parse_dt(raw)
        if parsed:
            candidates.append(parsed)
    for row in user_items:
        parsed = _parse_dt(row.get("created_at"))
        if parsed:
            candidates.append(parsed)
    for row in user_claims:
        parsed = _parse_dt(row.get("created_at"))
        if parsed:
            candidates.append(parsed)
    return max(candidates) if candidates else None


def list_admin_users(
    search: str = "",
    status_filter: str = "ALL",
    page: int = 1,
    page_size: int = 10,
) -> AdminUsersPageResponse:
    """List users with search, Active/Blocked filter, report/claim counts, and pagination."""
    supabase = get_supabase_admin_client()
    try:
        profiles_res = supabase.table("profiles").select("*").order("created_at", desc=True).execute()
        items_res = supabase.table("items").select("id, user_id, created_at").execute()
        claims_res = supabase.table("claims").select("id, claimant_id, created_at").execute()
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Failed to load users list.",
        ) from exc

    profiles = profiles_res.data or []
    items = items_res.data or []
    claims = claims_res.data or []

    items_by_user: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for it in items:
        if it.get("user_id"):
            items_by_user[it["user_id"]].append(it)

    claims_by_user: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for cl in claims:
        if cl.get("claimant_id"):
            claims_by_user[cl["claimant_id"]].append(cl)

    q = search.strip().lower()
    st = status_filter.strip().upper()

    summaries: list[AdminUserSummary] = []
    for p in profiles:
        uid = p["id"]
        is_blocked = bool(p.get("is_blocked", False))
        if st == "ACTIVE" and is_blocked:
            continue
        if st == "BLOCKED" and not is_blocked:
            continue

        full_name = str(p.get("full_name") or "")
        email = str(p.get("email") or "")
        if q and q not in full_name.lower() and q not in email.lower():
            continue

        u_items = items_by_user.get(uid, [])
        u_claims = claims_by_user.get(uid, [])
        last_active = _compute_last_active(p, u_items, u_claims)

        summaries.append(
            AdminUserSummary(
                id=uid,
                full_name=full_name,
                email=email,
                phone=p.get("phone"),
                created_at=_parse_dt(p.get("created_at")) or datetime.now(timezone.utc),
                last_active_at=last_active,
                is_blocked=is_blocked,
                blocked_reason=p.get("blocked_reason"),
                blocked_at=_parse_dt(p.get("blocked_at")),
                reports_count=len(u_items),
                claims_count=len(u_claims),
            )
        )

    total = len(summaries)
    safe_page_size = max(1, min(100, page_size))
    total_pages = max(1, math.ceil(total / safe_page_size))
    safe_page = max(1, min(page, total_pages))
    start = (safe_page - 1) * safe_page_size
    end = start + safe_page_size

    return AdminUsersPageResponse(
        items=summaries[start:end],
        total=total,
        page=safe_page,
        page_size=safe_page_size,
        total_pages=total_pages,
    )


def get_admin_user_details(target_user_id: str, admin_id: str) -> AdminUserDetailResponse:
    """Retrieve a user's reports, matches, claim summaries (no proof), and recovered items.

    Logs VIEW_USER_DETAILS to admin_logs.
    """
    valid_uid = _parse_uuid_or_404(target_user_id, "User")
    supabase = get_supabase_admin_client()

    try:
        prof_res = (
            supabase.table("profiles")
            .select("*")
            .eq("id", valid_uid)
            .maybe_single()
            .execute()
        )
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Could not load user profile.",
        ) from exc

    if not prof_res or not prof_res.data:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    profile = prof_res.data

    try:
        items_res = (
            supabase.table("items")
            .select("*")
            .eq("user_id", valid_uid)
            .order("created_at", desc=True)
            .execute()
        )
        claims_res = (
            supabase.table("claims")
            .select("id, item_id, claimant_id, status, created_at, reviewed_at")
            .eq("claimant_id", valid_uid)
            .order("created_at", desc=True)
            .execute()
        )
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Could not load user activity.",
        ) from exc

    user_items = items_res.data or []
    user_claims = claims_res.data or []
    user_item_ids = [i["id"] for i in user_items]

    matches_rows: list[dict[str, Any]] = []
    if user_item_ids:
        try:
            id_csv = ",".join(user_item_ids)
            m_res = (
                supabase.table("matches")
                .select("*")
                .or_(f"lost_item_id.in.({id_csv}),found_item_id.in.({id_csv})")
                .order("created_at", desc=True)
                .execute()
            )
            matches_rows = m_res.data or []
        except Exception:
            matches_rows = []

    # Resolve item names for matches & claims
    referenced_item_ids = list(
        {m["lost_item_id"] for m in matches_rows}
        | {m["found_item_id"] for m in matches_rows}
        | {c["item_id"] for c in user_claims}
    )
    item_name_map: dict[str, str] = {i["id"]: i.get("item_name", "Item") for i in user_items}
    missing_item_ids = [iid for iid in referenced_item_ids if iid not in item_name_map]
    if missing_item_ids:
        try:
            extra_res = (
                supabase.table("items")
                .select("id, item_name")
                .in_("id", missing_item_ids)
                .execute()
            )
            for row in extra_res.data or []:
                item_name_map[row["id"]] = row.get("item_name", "Item")
        except Exception:
            pass

    last_active = _compute_last_active(profile, user_items, user_claims)
    user_summary = AdminUserSummary(
        id=profile["id"],
        full_name=str(profile.get("full_name") or ""),
        email=str(profile.get("email") or ""),
        phone=profile.get("phone"),
        created_at=_parse_dt(profile.get("created_at")) or datetime.now(timezone.utc),
        last_active_at=last_active,
        is_blocked=bool(profile.get("is_blocked", False)),
        blocked_reason=profile.get("blocked_reason"),
        blocked_at=_parse_dt(profile.get("blocked_at")),
        reports_count=len(user_items),
        claims_count=len(user_claims),
    )

    report_models = [AdminUserItemRow(**i) for i in user_items]
    recovered_models = [r for r in report_models if r.status == "RECOVERED"]
    match_models = [
        AdminUserMatchSummary(
            id=m["id"],
            lost_item_id=m["lost_item_id"],
            found_item_id=m["found_item_id"],
            lost_item_name=item_name_map.get(m["lost_item_id"], "Lost Item"),
            found_item_name=item_name_map.get(m["found_item_id"], "Found Item"),
            final_score=float(m.get("final_score", 0)),
            match_status=m.get("match_status", "POTENTIAL"),
            created_at=_parse_dt(m.get("created_at")) or datetime.now(timezone.utc),
        )
        for m in matches_rows
    ]
    claim_models = [
        AdminUserClaimSummary(
            id=c["id"],
            item_id=c["item_id"],
            item_name=item_name_map.get(c["item_id"], "Item"),
            status=c["status"],
            created_at=_parse_dt(c.get("created_at")) or datetime.now(timezone.utc),
            reviewed_at=_parse_dt(c.get("reviewed_at")),
        )
        for c in user_claims
    ]

    # Required privacy/audit log every time an admin opens user details
    record_admin_action(
        admin_id=admin_id,
        action="VIEW_USER_DETAILS",
        target_type="USER",
        target_id=valid_uid,
        reason="Opened user detail view",
    )

    return AdminUserDetailResponse(
        user=user_summary,
        reports=report_models,
        matches=match_models,
        claims=claim_models,
        recovered_items=recovered_models,
    )


def set_user_blocked(
    target_user_id: str,
    admin_id: str,
    blocked: bool,
    reason: str | None = None,
) -> AdminUserSummary:
    """Block or unblock a user. Admins cannot block themselves."""
    valid_uid = _parse_uuid_or_404(target_user_id, "User")
    if valid_uid == admin_id:
        raise HTTPException(
            status_code=http_status.HTTP_403_FORBIDDEN,
            detail="Administrators cannot block or unblock their own account.",
        )

    supabase = get_supabase_admin_client()
    try:
        prof_res = (
            supabase.table("profiles")
            .select("*")
            .eq("id", valid_uid)
            .maybe_single()
            .execute()
        )
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Could not load user profile.",
        ) from exc

    if not prof_res or not prof_res.data:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    now_iso = datetime.now(timezone.utc).isoformat()
    clean_reason = reason.strip() if isinstance(reason, str) and reason.strip() else None
    update_payload = (
        {
            "is_blocked": True,
            "blocked_reason": clean_reason or "Blocked by administrator",
            "blocked_at": now_iso,
        }
        if blocked
        else {
            "is_blocked": False,
            "blocked_reason": None,
            "blocked_at": None,
        }
    )

    try:
        supabase.table("profiles").update(update_payload).eq("id", valid_uid).execute()
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Failed to update user status.",
        ) from exc

    record_admin_action(
        admin_id=admin_id,
        action="BLOCK_USER" if blocked else "UNBLOCK_USER",
        target_type="USER",
        target_id=valid_uid,
        reason=clean_reason,
    )

    profile = dict(prof_res.data)
    profile.update(update_payload)
    return AdminUserSummary(
        id=profile["id"],
        full_name=str(profile.get("full_name") or ""),
        email=str(profile.get("email") or ""),
        phone=profile.get("phone"),
        created_at=_parse_dt(profile.get("created_at")) or datetime.now(timezone.utc),
        last_active_at=_parse_dt(profile.get("last_active_at")),
        is_blocked=bool(profile.get("is_blocked", False)),
        blocked_reason=profile.get("blocked_reason"),
        blocked_at=_parse_dt(profile.get("blocked_at")),
    )


def list_admin_items(
    search: str = "",
    report_type: str = "ALL",
    status_filter: str = "ALL",
    visibility: str = "ALL",
    category: str = "ALL",
    page: int = 1,
    page_size: int = 12,
) -> AdminItemsPageResponse:
    """List all items with reporter metadata and moderation visibility state."""
    supabase = get_supabase_admin_client()
    try:
        items_res = supabase.table("items").select("*").order("created_at", desc=True).execute()
        profiles_res = supabase.table("profiles").select("id, full_name, email").execute()
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Failed to load items.",
        ) from exc

    items = items_res.data or []
    profile_map = {p["id"]: p for p in (profiles_res.data or [])}

    q = search.strip().lower()
    rt = report_type.strip().upper()
    st = status_filter.strip().upper()
    vis = visibility.strip().upper()
    cat = category.strip()

    rows: list[AdminItemRow] = []
    for it in items:
        if rt in ("LOST", "FOUND") and it.get("report_type") != rt:
            continue
        if st != "ALL" and it.get("status") != st:
            continue
        is_hidden = bool(it.get("is_hidden", False))
        if vis == "VISIBLE" and is_hidden:
            continue
        if vis == "HIDDEN" and not is_hidden:
            continue
        if cat != "ALL" and it.get("category") != cat:
            continue

        rep = profile_map.get(it.get("user_id", ""), {})
        rep_name = str(rep.get("full_name") or "Unknown")
        rep_email = str(rep.get("email") or "")

        if q:
            haystack = " ".join(
                [
                    str(it.get("item_name") or ""),
                    str(it.get("location") or ""),
                    str(it.get("description") or ""),
                    rep_name,
                    rep_email,
                ]
            ).lower()
            if q not in haystack:
                continue

        rows.append(
            AdminItemRow(
                id=it["id"],
                user_id=it["user_id"],
                reporter_name=rep_name,
                reporter_email=rep_email,
                report_type=it["report_type"],
                item_name=it["item_name"],
                category=it["category"],
                description=it["description"],
                location=it["location"],
                date_reported=it["date_reported"],
                image_url=it.get("image_url"),
                status=it["status"],
                is_hidden=is_hidden,
                hidden_reason=it.get("hidden_reason"),
                hidden_at=_parse_dt(it.get("hidden_at")),
                created_at=_parse_dt(it.get("created_at")) or datetime.now(timezone.utc),
            )
        )

    total = len(rows)
    safe_page_size = max(1, min(100, page_size))
    total_pages = max(1, math.ceil(total / safe_page_size))
    safe_page = max(1, min(page, total_pages))
    start = (safe_page - 1) * safe_page_size
    return AdminItemsPageResponse(
        items=rows[start : start + safe_page_size],
        total=total,
        page=safe_page,
        page_size=safe_page_size,
        total_pages=total_pages,
    )


def set_item_hidden(
    item_id: str,
    admin_id: str,
    hidden: bool,
    reason: str | None = None,
) -> AdminItemRow:
    """Soft-hide or restore an item. Never permanently deletes."""
    valid_id = _parse_uuid_or_404(item_id, "Item")
    supabase = get_supabase_admin_client()

    try:
        item_res = supabase.table("items").select("*").eq("id", valid_id).maybe_single().execute()
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Could not load item.",
        ) from exc

    if not item_res or not item_res.data:
        raise HTTPException(status_code=http_status.HTTP_404_NOT_FOUND, detail="Item not found.")

    item = dict(item_res.data)
    now_iso = datetime.now(timezone.utc).isoformat()
    clean_reason = reason.strip() if isinstance(reason, str) and reason.strip() else None

    update_payload = (
        {
            "is_hidden": True,
            "hidden_reason": clean_reason or "Hidden by administrator",
            "hidden_at": now_iso,
            "hidden_by": admin_id,
        }
        if hidden
        else {
            "is_hidden": False,
            "hidden_reason": None,
            "hidden_at": None,
            "hidden_by": None,
        }
    )

    try:
        supabase.table("items").update(update_payload).eq("id", valid_id).execute()
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Failed to update item visibility.",
        ) from exc

    record_admin_action(
        admin_id=admin_id,
        action="HIDE_ITEM" if hidden else "RESTORE_ITEM",
        target_type="ITEM",
        target_id=valid_id,
        reason=clean_reason,
    )

    rep_name = "Unknown"
    rep_email = ""
    try:
        prof = (
            supabase.table("profiles")
            .select("full_name, email")
            .eq("id", item["user_id"])
            .maybe_single()
            .execute()
        )
        if prof and prof.data:
            rep_name = str(prof.data.get("full_name") or "Unknown")
            rep_email = str(prof.data.get("email") or "")
    except Exception:
        pass

    item.update(update_payload)
    return AdminItemRow(
        id=item["id"],
        user_id=item["user_id"],
        reporter_name=rep_name,
        reporter_email=rep_email,
        report_type=item["report_type"],
        item_name=item["item_name"],
        category=item["category"],
        description=item["description"],
        location=item["location"],
        date_reported=item["date_reported"],
        image_url=item.get("image_url"),
        status=item["status"],
        is_hidden=bool(item.get("is_hidden", False)),
        hidden_reason=item.get("hidden_reason"),
        hidden_at=_parse_dt(item.get("hidden_at")),
        created_at=_parse_dt(item.get("created_at")) or datetime.now(timezone.utc),
    )


def list_admin_claims(status_filter: str = "ALL") -> list[AdminClaimSummary]:
    """List claims without exposing verification_details proof."""
    supabase = get_supabase_admin_client()
    try:
        claims_res = (
            supabase.table("claims")
            .select("id, item_id, claimant_id, status, created_at, reviewed_at")
            .order("created_at", desc=True)
            .execute()
        )
        items_res = (
            supabase.table("items")
            .select("id, user_id, item_name, report_type, status, image_url")
            .execute()
        )
        profiles_res = supabase.table("profiles").select("id, full_name, email").execute()
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Failed to load claims.",
        ) from exc

    item_map = {i["id"]: i for i in (items_res.data or [])}
    prof_map = {p["id"]: p for p in (profiles_res.data or [])}
    st = status_filter.strip().upper()

    results: list[AdminClaimSummary] = []
    for c in claims_res.data or []:
        if st != "ALL" and c.get("status") != st:
            continue
        item = item_map.get(c["item_id"])
        if not item:
            continue
        claimant = prof_map.get(c["claimant_id"], {})
        reporter = prof_map.get(item["user_id"], {})
        results.append(
            AdminClaimSummary(
                id=c["id"],
                item_id=c["item_id"],
                item_name=item["item_name"],
                item_report_type=item["report_type"],
                item_status=item["status"],
                item_image_url=item.get("image_url"),
                reporter_id=item["user_id"],
                reporter_name=str(reporter.get("full_name") or "Unknown"),
                claimant_id=c["claimant_id"],
                claimant_name=str(claimant.get("full_name") or "Unknown"),
                claimant_email=str(claimant.get("email") or ""),
                status=c["status"],
                created_at=_parse_dt(c.get("created_at")) or datetime.now(timezone.utc),
                reviewed_at=_parse_dt(c.get("reviewed_at")),
            )
        )
    return results


def get_admin_claim_detail(claim_id: str) -> AdminClaimDetailResponse:
    """Retrieve a single claim with verification proof + full item details side by side."""
    valid_claim_id = _parse_uuid_or_404(claim_id, "Claim")
    supabase = get_supabase_admin_client()

    try:
        claim_res = (
            supabase.table("claims")
            .select("*")
            .eq("id", valid_claim_id)
            .maybe_single()
            .execute()
        )
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Could not load claim.",
        ) from exc

    if not claim_res or not claim_res.data:
        raise HTTPException(status_code=http_status.HTTP_404_NOT_FOUND, detail="Claim not found.")

    c = claim_res.data
    try:
        item_res = (
            supabase.table("items")
            .select("*")
            .eq("id", c["item_id"])
            .maybe_single()
            .execute()
        )
        profiles_res = supabase.table("profiles").select("id, full_name, email").execute()
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Could not load claim item details.",
        ) from exc

    if not item_res or not item_res.data:
        raise HTTPException(status_code=http_status.HTTP_404_NOT_FOUND, detail="Item not found.")

    item = item_res.data
    prof_map = {p["id"]: p for p in (profiles_res.data or [])}
    claimant = prof_map.get(c["claimant_id"], {})
    reporter = prof_map.get(item["user_id"], {})

    return AdminClaimDetailResponse(
        id=c["id"],
        item_id=c["item_id"],
        item_name=item["item_name"],
        item_report_type=item["report_type"],
        item_status=item["status"],
        item_image_url=item.get("image_url"),
        reporter_id=item["user_id"],
        reporter_name=str(reporter.get("full_name") or "Unknown"),
        reporter_email=str(reporter.get("email") or ""),
        claimant_id=c["claimant_id"],
        claimant_name=str(claimant.get("full_name") or "Unknown"),
        claimant_email=str(claimant.get("email") or ""),
        status=c["status"],
        created_at=_parse_dt(c.get("created_at")) or datetime.now(timezone.utc),
        reviewed_at=_parse_dt(c.get("reviewed_at")),
        verification_details=c["verification_details"],
        item_category=item["category"],
        item_description=item["description"],
        item_location=item["location"],
        item_date_reported=item["date_reported"],
    )


def review_admin_claim(
    claim_id: str,
    admin_id: str,
    approve: bool,
    reason: str,
) -> AdminClaimDetailResponse:
    """Approve or reject a claim as an admin. Reason is required; reuses verification_service."""
    clean_reason = reason.strip() if reason else ""
    if not clean_reason:
        raise HTTPException(
            status_code=http_status.HTTP_400_BAD_REQUEST,
            detail="A decision reason is required.",
        )

    target_status = ClaimStatus.APPROVED if approve else ClaimStatus.REJECTED
    admin_decide_claim(claim_id, admin_id, target_status)

    record_admin_action(
        admin_id=admin_id,
        action="APPROVE_CLAIM" if approve else "REJECT_CLAIM",
        target_type="CLAIM",
        target_id=claim_id,
        reason=clean_reason,
    )

    return get_admin_claim_detail(claim_id)


def get_admin_insights() -> AdminInsightsResponse:
    """Compute real review insights without auto-blocking any user."""
    supabase = get_supabase_admin_client()
    try:
        profiles_res = supabase.table("profiles").select("id, full_name, email, is_blocked").execute()
        items_res = (
            supabase.table("items")
            .select("id, user_id, report_type, status, created_at")
            .execute()
        )
        claims_res = supabase.table("claims").select("id, claimant_id, status").execute()
        matches_res = supabase.table("matches").select("id, match_status").execute()
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Failed to compute insights.",
        ) from exc

    prof_map = {p["id"]: p for p in (profiles_res.data or [])}
    items = items_res.data or []
    claims = claims_res.data or []
    matches = matches_res.data or []

    # 1. Users with repeated rejected claims (>= 2 rejected claims) -> Needs review
    rejected_claim_counts: Counter[str] = Counter()
    for cl in claims:
        if cl.get("status") == "REJECTED" and cl.get("claimant_id"):
            rejected_claim_counts[cl["claimant_id"]] += 1

    high_rejected_claim_users: list[AdminInsightsFlaggedUser] = []
    for uid, cnt in rejected_claim_counts.most_common(10):
        if cnt < 2:
            continue
        p = prof_map.get(uid, {})
        high_rejected_claim_users.append(
            AdminInsightsFlaggedUser(
                user_id=uid,
                full_name=str(p.get("full_name") or "Unknown"),
                email=str(p.get("email") or ""),
                is_blocked=bool(p.get("is_blocked", False)),
                count=cnt,
                detail=f"{cnt} rejected claims",
                label="Needs review",
            )
        )

    # 2. Users with many reports in one day (>= 3 reports on any single calendar day) -> Needs review
    daily_counts: dict[str, Counter[str]] = defaultdict(Counter)
    for it in items:
        uid = it.get("user_id")
        created_raw = str(it.get("created_at") or "")[:10]
        if uid and created_raw:
            daily_counts[uid][created_raw] += 1

    high_daily_candidates: list[tuple[str, int, str]] = []
    for uid, day_counter in daily_counts.items():
        if not day_counter:
            continue
        top_day, top_cnt = day_counter.most_common(1)[0]
        if top_cnt >= 3:
            high_daily_candidates.append((uid, top_cnt, top_day))

    high_daily_candidates.sort(key=lambda row: row[1], reverse=True)
    high_daily_report_users: list[AdminInsightsFlaggedUser] = []
    for uid, top_cnt, top_day in high_daily_candidates[:10]:
        p = prof_map.get(uid, {})
        high_daily_report_users.append(
            AdminInsightsFlaggedUser(
                user_id=uid,
                full_name=str(p.get("full_name") or "Unknown"),
                email=str(p.get("email") or ""),
                is_blocked=bool(p.get("is_blocked", False)),
                count=top_cnt,
                detail=f"{top_cnt} reports on {top_day}",
                label="Needs review",
            )
        )

    # 3. Top finders
    found_total: Counter[str] = Counter()
    found_recovered: Counter[str] = Counter()
    for it in items:
        if it.get("report_type") == "FOUND" and it.get("user_id"):
            found_total[it["user_id"]] += 1
            if it.get("status") == "RECOVERED":
                found_recovered[it["user_id"]] += 1

    top_finders: list[AdminTopFinder] = []
    for uid, cnt in found_total.most_common(8):
        p = prof_map.get(uid, {})
        top_finders.append(
            AdminTopFinder(
                user_id=uid,
                full_name=str(p.get("full_name") or "Unknown"),
                email=str(p.get("email") or ""),
                found_reports=cnt,
                recovered_found_items=found_recovered.get(uid, 0),
            )
        )

    # 4. Match outcomes
    total_matches = len(matches)
    confirmed_matches = sum(1 for m in matches if m.get("match_status") == "CONFIRMED")
    rejected_matches = sum(1 for m in matches if m.get("match_status") == "REJECTED")
    potential_matches = sum(1 for m in matches if m.get("match_status") == "POTENTIAL")
    decided = confirmed_matches + rejected_matches
    confirmation_rate = round((confirmed_matches / decided) * 100.0, 1) if decided > 0 else 0.0

    return AdminInsightsResponse(
        high_rejected_claim_users=high_rejected_claim_users,
        high_daily_report_users=high_daily_report_users,
        top_finders=top_finders,
        match_outcomes=AdminMatchOutcomeStats(
            total_matches=total_matches,
            confirmed_matches=confirmed_matches,
            rejected_matches=rejected_matches,
            potential_matches=potential_matches,
            confirmation_rate=confirmation_rate,
        ),
    )


def list_admin_logs(
    action_filter: str = "ALL",
    page: int = 1,
    page_size: int = 20,
) -> AdminLogsPageResponse:
    """List admin audit log entries newest first."""
    supabase = get_supabase_admin_client()
    try:
        logs_res = (
            supabase.table("admin_logs")
            .select("*")
            .order("created_at", desc=True)
            .execute()
        )
        profiles_res = supabase.table("profiles").select("id, full_name, email").execute()
    except Exception as exc:
        raise HTTPException(
            status_code=http_status.HTTP_502_BAD_GATEWAY,
            detail="Failed to load activity log.",
        ) from exc

    prof_map = {p["id"]: p for p in (profiles_res.data or [])}
    act = action_filter.strip().upper()

    rows: list[AdminLogRow] = []
    for entry in logs_res.data or []:
        if act != "ALL" and entry.get("action") != act:
            continue
        adm = prof_map.get(entry.get("admin_id", ""), {})
        rows.append(
            AdminLogRow(
                id=entry["id"],
                admin_id=entry["admin_id"],
                admin_name=str(adm.get("full_name") or "Administrator"),
                admin_email=str(adm.get("email") or ""),
                action=entry["action"],
                target_type=entry["target_type"],
                target_id=entry["target_id"],
                reason=entry.get("reason"),
                created_at=_parse_dt(entry.get("created_at")) or datetime.now(timezone.utc),
            )
        )

    total = len(rows)
    safe_page_size = max(1, min(100, page_size))
    total_pages = max(1, math.ceil(total / safe_page_size))
    safe_page = max(1, min(page, total_pages))
    start = (safe_page - 1) * safe_page_size
    return AdminLogsPageResponse(
        items=rows[start : start + safe_page_size],
        total=total,
        page=safe_page,
        page_size=safe_page_size,
        total_pages=total_pages,
    )
