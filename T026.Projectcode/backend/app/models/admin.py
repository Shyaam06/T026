"""Pydantic schemas for Admin API responses and moderation payloads."""

from datetime import date, datetime
from pydantic import BaseModel, Field

from app.models.claim import ClaimStatus
from app.models.item import ItemCategory, ItemStatus, ReportType
from app.models.match import MatchStatus


class UserRoleResponse(BaseModel):
    is_admin: bool
    is_blocked: bool = False


class ModerationActionRequest(BaseModel):
    reason: str | None = Field(default=None, max_length=500)


class ClaimDecisionRequest(BaseModel):
    reason: str = Field(..., min_length=1, max_length=500)


class WeeklyReportPoint(BaseModel):
    week_label: str
    week_start: str
    lost: int
    found: int


class TopLocationPoint(BaseModel):
    location: str
    count: int


class LostCategoryPoint(BaseModel):
    category: str
    count: int


class AdminOverviewResponse(BaseModel):
    total_users: int
    total_lost: int
    total_found: int
    total_matches: int
    total_recovered: int
    pending_claims: int
    recovery_rate: float
    reports_per_week: list[WeeklyReportPoint]
    top_locations: list[TopLocationPoint]
    most_lost_categories: list[LostCategoryPoint]


class AdminUserSummary(BaseModel):
    id: str
    full_name: str
    email: str
    phone: str | None = None
    created_at: datetime
    last_active_at: datetime | None = None
    is_blocked: bool = False
    blocked_reason: str | None = None
    blocked_at: datetime | None = None
    reports_count: int = 0
    claims_count: int = 0


class AdminUsersPageResponse(BaseModel):
    items: list[AdminUserSummary]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminUserMatchSummary(BaseModel):
    id: str
    lost_item_id: str
    found_item_id: str
    lost_item_name: str
    found_item_name: str
    final_score: float
    match_status: MatchStatus
    created_at: datetime


class AdminUserClaimSummary(BaseModel):
    """Summary of claims involving a user — omits verification_details proof for privacy."""

    id: str
    item_id: str
    item_name: str
    status: ClaimStatus
    created_at: datetime
    reviewed_at: datetime | None = None


class AdminUserItemRow(BaseModel):
    id: str
    user_id: str
    report_type: ReportType
    item_name: str
    category: ItemCategory
    description: str
    location: str
    date_reported: date
    image_url: str | None = None
    status: ItemStatus
    is_hidden: bool = False
    hidden_reason: str | None = None
    created_at: datetime


class AdminUserDetailResponse(BaseModel):
    user: AdminUserSummary
    reports: list[AdminUserItemRow]
    matches: list[AdminUserMatchSummary]
    claims: list[AdminUserClaimSummary]
    recovered_items: list[AdminUserItemRow]


class AdminItemRow(BaseModel):
    id: str
    user_id: str
    reporter_name: str
    reporter_email: str
    report_type: ReportType
    item_name: str
    category: ItemCategory
    description: str
    location: str
    date_reported: date
    image_url: str | None = None
    status: ItemStatus
    is_hidden: bool = False
    hidden_reason: str | None = None
    hidden_at: datetime | None = None
    created_at: datetime


class AdminItemsPageResponse(BaseModel):
    items: list[AdminItemRow]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminClaimSummary(BaseModel):
    """List view of claims — deliberately excludes verification_details proof."""

    id: str
    item_id: str
    item_name: str
    item_report_type: ReportType
    item_status: ItemStatus
    item_image_url: str | None = None
    reporter_id: str
    reporter_name: str
    claimant_id: str
    claimant_name: str
    claimant_email: str
    status: ClaimStatus
    created_at: datetime
    reviewed_at: datetime | None = None


class AdminClaimDetailResponse(AdminClaimSummary):
    """Dedicated claim review payload including proof and full item metadata."""

    verification_details: str
    item_category: ItemCategory
    item_description: str
    item_location: str
    item_date_reported: date
    reporter_email: str


class AdminInsightsFlaggedUser(BaseModel):
    user_id: str
    full_name: str
    email: str
    is_blocked: bool
    count: int
    detail: str
    label: str = "Needs review"


class AdminTopFinder(BaseModel):
    user_id: str
    full_name: str
    email: str
    found_reports: int
    recovered_found_items: int


class AdminMatchOutcomeStats(BaseModel):
    total_matches: int
    confirmed_matches: int
    rejected_matches: int
    potential_matches: int
    confirmation_rate: float


class AdminInsightsResponse(BaseModel):
    high_rejected_claim_users: list[AdminInsightsFlaggedUser]
    high_daily_report_users: list[AdminInsightsFlaggedUser]
    top_finders: list[AdminTopFinder]
    match_outcomes: AdminMatchOutcomeStats


class AdminLogRow(BaseModel):
    id: str
    admin_id: str
    admin_name: str
    admin_email: str
    action: str
    target_type: str
    target_id: str
    reason: str | None = None
    created_at: datetime


class AdminLogsPageResponse(BaseModel):
    items: list[AdminLogRow]
    total: int
    page: int
    page_size: int
    total_pages: int
