from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core.security import CurrentUser, get_current_user
from app.database.connection import get_supabase_admin_client

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


class DashboardStats(BaseModel):
    total_lost: int
    total_found: int
    potential_matches: int
    recovered_items: int


@router.get("/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: CurrentUser = Depends(get_current_user)) -> DashboardStats:
    """Aggregate community-wide visible counts across all accounts.

    Excludes admin-hidden items and reads directly from items/matches tables
    so figures are always real.
    """
    _ = current_user
    supabase = get_supabase_admin_client()

    lost_count = (
        supabase.table("items")
        .select("id", count="exact")
        .eq("is_hidden", False)
        .eq("report_type", "LOST")
        .execute()
    )
    found_count = (
        supabase.table("items")
        .select("id", count="exact")
        .eq("is_hidden", False)
        .eq("report_type", "FOUND")
        .execute()
    )
    recovered_count = (
        supabase.table("items")
        .select("id", count="exact")
        .eq("is_hidden", False)
        .eq("status", "RECOVERED")
        .execute()
    )

    visible_items = supabase.table("items").select("id").eq("is_hidden", False).execute()
    visible_ids = {row["id"] for row in (visible_items.data or [])}

    potential_matches = 0
    if visible_ids:
        try:
            matches_res = (
                supabase.table("matches")
                .select("lost_item_id,found_item_id,match_status")
                .execute()
            )
            potential_matches = sum(
                1
                for m in (matches_res.data or [])
                if m.get("match_status") != "REJECTED"
                and m.get("lost_item_id") in visible_ids
                and m.get("found_item_id") in visible_ids
            )
        except Exception:
            potential_matches = 0

    return DashboardStats(
        total_lost=lost_count.count or 0,
        total_found=found_count.count or 0,
        potential_matches=potential_matches,
        recovered_items=recovered_count.count or 0,
    )
