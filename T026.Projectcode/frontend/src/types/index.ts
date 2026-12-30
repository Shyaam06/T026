export type ReportType = 'LOST' | 'FOUND'

export type ItemStatus = 'ACTIVE' | 'MATCHED' | 'CLAIMED' | 'RECOVERED' | 'CLOSED'

export type ItemCategory =
  | 'Electronics'
  | 'Personal Items'
  | 'Documents'
  | 'Accessories'
  | 'Clothing'
  | 'Books'
  | 'Keys'
  | 'Bags'
  | 'Other'

export interface Item {
  id: string
  user_id: string
  reporter_name?: string | null
  report_type: ReportType
  item_name: string
  category: ItemCategory
  description: string
  location: string
  date_reported: string
  image_url: string | null
  status: ItemStatus
  is_hidden?: boolean
  created_at: string
  updated_at: string
}

export interface MatchBreakdown {
  image_similarity: number
  text_similarity: number
  location_similarity: number
  date_similarity: number
  final_score: number
}

export type MatchStatus = 'POTENTIAL' | 'CONFIRMED' | 'REJECTED'

export interface Match extends MatchBreakdown {
  id: string
  lost_item_id: string
  found_item_id: string
  match_status: MatchStatus
  created_at: string
  matched_item?: Item
}

export interface Profile {
  id: string
  full_name: string
  email: string
  phone: string | null
  is_blocked?: boolean
  created_at: string
}

export interface AppNotification {
  id: string
  user_id: string
  match_id: string | null
  title: string
  message: string
  is_read: boolean
  created_at: string
  image_url?: string | null
  target_item_id?: string | null
  candidate_item_id?: string | null
  match_status?: MatchStatus | null
}

export interface DashboardStats {
  total_lost: number
  total_found: number
  potential_matches: number
  recovered_items: number
}

export type ClaimStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface Claim {
  id: string
  item_id: string
  claimant_id: string
  verification_details: string
  status: ClaimStatus
  created_at: string
  reviewed_at: string | null
  claimant_name?: string | null
}

export interface MatchingConfig {
  match_weight_image: number
  match_weight_text: number
  match_weight_location: number
  match_weight_date: number
  match_threshold_strong: number
  match_threshold_possible: number
}

// ---------- Admin Dashboard Types ----------

export interface UserRole {
  is_admin: boolean
  is_blocked: boolean
}

export interface WeeklyReportPoint {
  week_label: string
  week_start: string
  lost: number
  found: number
}

export interface TopLocationPoint {
  location: string
  count: number
}

export interface LostCategoryPoint {
  category: string
  count: number
}

export interface AdminOverview {
  total_users: number
  total_lost: number
  total_found: number
  total_matches: number
  total_recovered: number
  pending_claims: number
  recovery_rate: number
  reports_per_week: WeeklyReportPoint[]
  top_locations: TopLocationPoint[]
  most_lost_categories: LostCategoryPoint[]
}

export interface AdminUserSummary {
  id: string
  full_name: string
  email: string
  phone: string | null
  created_at: string
  last_active_at: string | null
  is_blocked: boolean
  blocked_reason: string | null
  blocked_at: string | null
  reports_count: number
  claims_count: number
}

export interface AdminUsersPage {
  items: AdminUserSummary[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface AdminUserMatchSummary {
  id: string
  lost_item_id: string
  found_item_id: string
  lost_item_name: string
  found_item_name: string
  final_score: number
  match_status: MatchStatus
  created_at: string
}

export interface AdminUserClaimSummary {
  id: string
  item_id: string
  item_name: string
  status: ClaimStatus
  created_at: string
  reviewed_at: string | null
}

export interface AdminUserItemRow {
  id: string
  user_id: string
  report_type: ReportType
  item_name: string
  category: ItemCategory
  description: string
  location: string
  date_reported: string
  image_url: string | null
  status: ItemStatus
  is_hidden: boolean
  hidden_reason: string | null
  created_at: string
}

export interface AdminUserDetail {
  user: AdminUserSummary
  reports: AdminUserItemRow[]
  matches: AdminUserMatchSummary[]
  claims: AdminUserClaimSummary[]
  recovered_items: AdminUserItemRow[]
}

export interface AdminItemRow {
  id: string
  user_id: string
  reporter_name: string
  reporter_email: string
  report_type: ReportType
  item_name: string
  category: ItemCategory
  description: string
  location: string
  date_reported: string
  image_url: string | null
  status: ItemStatus
  is_hidden: boolean
  hidden_reason: string | null
  hidden_at: string | null
  created_at: string
}

export interface AdminItemsPage {
  items: AdminItemRow[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface AdminClaimSummary {
  id: string
  item_id: string
  item_name: string
  item_report_type: ReportType
  item_status: ItemStatus
  item_image_url: string | null
  reporter_id: string
  reporter_name: string
  claimant_id: string
  claimant_name: string
  claimant_email: string
  status: ClaimStatus
  created_at: string
  reviewed_at: string | null
}

export interface AdminClaimDetail extends AdminClaimSummary {
  verification_details: string
  item_category: ItemCategory
  item_description: string
  item_location: string
  item_date_reported: string
  reporter_email: string
}

export interface AdminInsightsFlaggedUser {
  user_id: string
  full_name: string
  email: string
  is_blocked: boolean
  count: number
  detail: string
  label: string
}

export interface AdminTopFinder {
  user_id: string
  full_name: string
  email: string
  found_reports: number
  recovered_found_items: number
}

export interface AdminMatchOutcomeStats {
  total_matches: number
  confirmed_matches: number
  rejected_matches: number
  potential_matches: number
  confirmation_rate: number
}

export interface AdminInsights {
  high_rejected_claim_users: AdminInsightsFlaggedUser[]
  high_daily_report_users: AdminInsightsFlaggedUser[]
  top_finders: AdminTopFinder[]
  match_outcomes: AdminMatchOutcomeStats
}

export interface AdminLogRow {
  id: string
  admin_id: string
  admin_name: string
  admin_email: string
  action: string
  target_type: string
  target_id: string
  reason: string | null
  created_at: string
}

export interface AdminLogsPage {
  items: AdminLogRow[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

