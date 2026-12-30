"""Admin Dashboard API routes & /me/role endpoint.

All /admin routes enforce `require_admin` (401 unauthenticated, 403 non-admin)
and keep business logic cleanly inside app/services/admin_service.py.
"""

from fastapi import APIRouter, Depends, Query

from app.core.security import CurrentUser, get_current_user, require_admin
from app.models.admin import (
    AdminClaimDetailResponse,
    AdminClaimSummary,
    AdminInsightsResponse,
    AdminItemRow,
    AdminItemsPageResponse,
    AdminLogsPageResponse,
    AdminOverviewResponse,
    AdminUserDetailResponse,
    AdminUsersPageResponse,
    ClaimDecisionRequest,
    ModerationActionRequest,
    UserRoleResponse,
)
from app.services.admin_service import (
    get_admin_claim_detail,
    get_admin_insights,
    get_admin_overview,
    get_admin_user_details,
    get_user_role_status,
    list_admin_claims,
    list_admin_items,
    list_admin_logs,
    list_admin_users,
    review_admin_claim,
    set_item_hidden,
    set_user_blocked,
)

me_router = APIRouter(prefix="/me", tags=["auth"])
router = APIRouter(
    prefix="/admin",
    tags=["admin"],
    dependencies=[Depends(require_admin)],
)


@me_router.get("/role", response_model=UserRoleResponse)
async def get_my_role(
    current_user: CurrentUser = Depends(get_current_user),
) -> UserRoleResponse:
    """Return whether the current authenticated user is an admin and/or blocked."""
    return get_user_role_status(current_user.id)


@router.get("/overview", response_model=AdminOverviewResponse)
async def admin_overview(
    _admin: CurrentUser = Depends(require_admin),
) -> AdminOverviewResponse:
    return get_admin_overview()


@router.get("/users", response_model=AdminUsersPageResponse)
async def admin_list_users(
    search: str = Query(default=""),
    status: str = Query(default="ALL"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    _admin: CurrentUser = Depends(require_admin),
) -> AdminUsersPageResponse:
    return list_admin_users(search=search, status_filter=status, page=page, page_size=page_size)


@router.get("/users/{user_id}", response_model=AdminUserDetailResponse)
async def admin_get_user_details(
    user_id: str,
    admin: CurrentUser = Depends(require_admin),
) -> AdminUserDetailResponse:
    return get_admin_user_details(user_id, admin.id)


@router.patch("/users/{user_id}/block", response_model=dict)
async def admin_block_user(
    user_id: str,
    payload: ModerationActionRequest | None = None,
    admin: CurrentUser = Depends(require_admin),
) -> dict:
    user = set_user_blocked(user_id, admin.id, blocked=True, reason=payload.reason if payload else None)
    return user.model_dump()


@router.patch("/users/{user_id}/unblock", response_model=dict)
async def admin_unblock_user(
    user_id: str,
    payload: ModerationActionRequest | None = None,
    admin: CurrentUser = Depends(require_admin),
) -> dict:
    user = set_user_blocked(user_id, admin.id, blocked=False, reason=payload.reason if payload else None)
    return user.model_dump()


@router.get("/items", response_model=AdminItemsPageResponse)
async def admin_list_items(
    search: str = Query(default=""),
    report_type: str = Query(default="ALL"),
    status: str = Query(default="ALL"),
    visibility: str = Query(default="ALL"),
    category: str = Query(default="ALL"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    _admin: CurrentUser = Depends(require_admin),
) -> AdminItemsPageResponse:
    return list_admin_items(
        search=search,
        report_type=report_type,
        status_filter=status,
        visibility=visibility,
        category=category,
        page=page,
        page_size=page_size,
    )


@router.patch("/items/{item_id}/hide", response_model=AdminItemRow)
async def admin_hide_item(
    item_id: str,
    payload: ModerationActionRequest | None = None,
    admin: CurrentUser = Depends(require_admin),
) -> AdminItemRow:
    return set_item_hidden(item_id, admin.id, hidden=True, reason=payload.reason if payload else None)


@router.patch("/items/{item_id}/restore", response_model=AdminItemRow)
async def admin_restore_item(
    item_id: str,
    payload: ModerationActionRequest | None = None,
    admin: CurrentUser = Depends(require_admin),
) -> AdminItemRow:
    return set_item_hidden(item_id, admin.id, hidden=False, reason=payload.reason if payload else None)


@router.get("/claims", response_model=list[AdminClaimSummary])
async def admin_list_claims(
    status: str = Query(default="ALL"),
    _admin: CurrentUser = Depends(require_admin),
) -> list[AdminClaimSummary]:
    return list_admin_claims(status_filter=status)


@router.get("/claims/{claim_id}", response_model=AdminClaimDetailResponse)
async def admin_get_claim(
    claim_id: str,
    _admin: CurrentUser = Depends(require_admin),
) -> AdminClaimDetailResponse:
    return get_admin_claim_detail(claim_id)


@router.patch("/claims/{claim_id}/approve", response_model=AdminClaimDetailResponse)
async def admin_approve_claim(
    claim_id: str,
    payload: ClaimDecisionRequest,
    admin: CurrentUser = Depends(require_admin),
) -> AdminClaimDetailResponse:
    return review_admin_claim(claim_id, admin.id, approve=True, reason=payload.reason)


@router.patch("/claims/{claim_id}/reject", response_model=AdminClaimDetailResponse)
async def admin_reject_claim(
    claim_id: str,
    payload: ClaimDecisionRequest,
    admin: CurrentUser = Depends(require_admin),
) -> AdminClaimDetailResponse:
    return review_admin_claim(claim_id, admin.id, approve=False, reason=payload.reason)


@router.get("/insights", response_model=AdminInsightsResponse)
async def admin_insights(
    _admin: CurrentUser = Depends(require_admin),
) -> AdminInsightsResponse:
    return get_admin_insights()


@router.get("/logs", response_model=AdminLogsPageResponse)
async def admin_logs(
    action: str = Query(default="ALL"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    _admin: CurrentUser = Depends(require_admin),
) -> AdminLogsPageResponse:
    return list_admin_logs(action_filter=action, page=page, page_size=page_size)
