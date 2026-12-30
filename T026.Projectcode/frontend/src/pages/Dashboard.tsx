import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  PackageSearch,
  Sparkles,
  AlertCircle,
  ImageOff,
  Inbox,
  ArrowRight,
  ArrowUpRight,
  Clock,
  MapPin,
  CheckCircle,
  Plus,
  User as UserIcon,
} from 'lucide-react'
import { api } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { ReportTypeBadge, StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatMatchAlertTitle, getMatchStatusLabel } from '@/utils/matchDisplay'
import type { AppNotification, DashboardStats, Item, ReportType } from '@/types'

function getTimeOfDayGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [allItems, setAllItems] = useState<Item[] | null>(null)
  const [recentLoading, setRecentLoading] = useState(true)
  const [recentError, setRecentError] = useState<string | null>(null)
  const [recentFilter, setRecentFilter] = useState<'ALL' | ReportType>('ALL')

  const [matchAlerts, setMatchAlerts] = useState<AppNotification[]>([])
  const [alertsLoading, setAlertsLoading] = useState(true)
  const [alertsError, setAlertsError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setRecentLoading(true)
    setRecentError(null)
    setAlertsLoading(true)
    setAlertsError(null)

    api
      .get<DashboardStats>('/dashboard/stats')
      .then((res) => {
        if (!cancelled) setStats(res.data)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    api
      .get<Item[]>('/items')
      .then((res) => {
        if (!cancelled) setAllItems(res.data || [])
      })
      .catch((err) => {
        if (!cancelled) setRecentError(err.message)
      })
      .finally(() => {
        if (!cancelled) setRecentLoading(false)
      })

    api
      .get<AppNotification[]>('/notifications')
      .then((res) => {
        if (!cancelled) {
          const matchesOnly = (res.data || [])
            .filter((n) => !!n.match_id)
            .slice(0, 3)
          setMatchAlerts(matchesOnly)
        }
      })
      .catch((err) => {
        if (!cancelled) setAlertsError(err.message)
      })
      .finally(() => {
        if (!cancelled) setAlertsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    (user?.email ? user.email.split('@')[0] : 'there')

  const recentItems = useMemo(() => {
    if (!allItems) return null
    const filtered =
      recentFilter === 'ALL'
        ? allItems
        : allItems.filter((item) => item.report_type === recentFilter)
    return filtered.slice(0, 8)
  }, [allItems, recentFilter])

  const totalReported = (stats?.total_lost ?? 0) + (stats?.total_found ?? 0)
  const recoveryPct =
    totalReported > 0
      ? Math.min(100, Math.round(((stats?.recovered_items ?? 0) / totalReported) * 100))
      : 0
  const filledBars = Math.round((recoveryPct / 100) * 18)

  const pipelineCounts = useMemo(() => {
    const list = allItems || []
    return [
      { label: 'Active', count: list.filter((i) => i.status === 'ACTIVE').length, tone: 'bg-found-text' },
      { label: 'Matched', count: list.filter((i) => i.status === 'MATCHED').length, tone: 'bg-primary' },
      { label: 'Claimed', count: list.filter((i) => i.status === 'CLAIMED').length, tone: 'bg-amber-500' },
      { label: 'Recovered', count: list.filter((i) => i.status === 'RECOVERED').length, tone: 'bg-recovered-text' },
    ]
  }, [allItems])

  const maxPipelineCount = Math.max(1, ...pipelineCounts.map((p) => p.count))

  const today = new Date()
  const dayNum = today.getDate()
  const dayLabel = today.toLocaleDateString(undefined, { weekday: 'short', month: 'long' })
  const unreadMatchCount = matchAlerts.filter((a) => !a.is_read).length

  return (
    <div className="space-y-6 pb-8 w-full">
      {/* Error Banner */}
      {error && (
        <div className="flex items-start gap-3 rounded-[16px] border border-lost-border bg-lost-bg p-4 text-ui-body text-lost-text">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-lost-text" />
          <div>
            <p className="font-semibold">Unable to load dashboard stats</p>
            <p className="mt-0.5 text-caption font-normal text-lost-text">{error}</p>
          </div>
        </div>
      )}

      {/* Main Bento Grid: Left Workspace (8 cols) + Right AI Spotlight (4 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN (8 cols) */}
        <div className="lg:col-span-8 space-y-6 min-w-0">
          {/* Editorial Greeting + Quick Action Row */}
          <div className="flex flex-col gap-4 pt-1">
            <div>
              <h1 className="text-page-title font-bold tracking-tight text-ink-heading leading-tight break-words">
                {getTimeOfDayGreeting()}, {displayName}
              </h1>
              <p className="text-[24px] sm:text-[28px] font-normal tracking-tight text-ink-small leading-snug">
                here&apos;s today at a glance.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Date Chip */}
              <div className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-line bg-surface pl-1.5 pr-4 py-1 shadow-2xs">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-page border border-line text-caption font-semibold text-ink-heading">
                  {dayNum}
                </span>
                <span className="text-caption font-normal text-ink-body">{dayLabel}</span>
              </div>

              <Link to="/report/lost">
                <Button
                  variant="primary"
                  size="md"
                  className="rounded-full"
                  icon={<Plus className="h-4 w-4" />}
                >
                  Report Lost
                </Button>
              </Link>

              <Link to="/report/found">
                <Button
                  variant="found"
                  size="md"
                  className="rounded-full"
                  icon={<PackageSearch className="h-4 w-4 text-found-text" />}
                >
                  Report Found
                </Button>
              </Link>
            </div>
          </div>

          {/* 4 Stat Cards Row (4 desktop, 2 tablet, 1 mobile) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Card 1: Lost Reports (White Card + Sparkline) */}
            <Link
              to="/my-items?scope=all&type=LOST"
              className="group block rounded-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Card hover className="h-full flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-lost-bg border border-lost-border text-lost-text">
                    <Search className="h-4 w-4" />
                  </span>
                  <span className="rounded-full border border-lost-border bg-lost-bg px-2.5 py-0.5 text-badge font-semibold text-lost-text">
                    Lost
                  </span>
                </div>

                <div className="mt-5 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-caption font-normal text-ink-small">Lost Reports</p>
                    {loading ? (
                      <Skeleton className="mt-1 h-9 w-14" />
                    ) : (
                      <p className="mt-1 text-card-num font-bold text-ink-heading tabular-nums leading-none">
                        {String(stats?.total_lost ?? 0).padStart(2, '0')}
                      </p>
                    )}
                    <p className="mt-1.5 text-badge font-semibold text-ink-small">Being tracked</p>
                  </div>

                  {/* Decorative Trend Curve */}
                  <svg className="h-10 w-16 text-lost-text/75 shrink-0" viewBox="0 0 64 36" fill="none" aria-hidden="true">
                    <path
                      d="M2 28C10 28 14 18 22 18C30 18 34 25 42 14C48 6 54 10 62 4"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </Card>
            </Link>

            {/* Card 2: Found Reports (Featured Solid Indigo Bento Card) */}
            <Link
              to="/my-items?type=FOUND"
              className="group block rounded-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="relative h-full overflow-hidden rounded-[16px] border border-primary bg-primary p-6 text-white shadow-[0_6px_20px_rgba(79,70,229,0.22)] transition-all duration-200 hover:bg-primary-hover flex flex-col justify-between">
                {/* Concentric corner decoration */}
                <div className="pointer-events-none absolute -bottom-10 -right-10 h-32 w-32 rounded-full border border-white/15" />
                <div className="pointer-events-none absolute -bottom-16 -right-16 h-44 w-44 rounded-full border border-white/10" />

                <div className="relative flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white border border-white/20">
                    <PackageSearch className="h-4 w-4" />
                  </span>
                  <span className="rounded-full bg-white/15 border border-white/20 px-2.5 py-0.5 text-badge font-semibold text-white">
                    Found
                  </span>
                </div>

                <div className="relative mt-5">
                  <p className="text-caption font-normal text-primary-light">Found Reports</p>
                  {loading ? (
                    <div className="mt-1 h-9 w-14 animate-pulse rounded-[10px] bg-white/20" />
                  ) : (
                    <p className="mt-1 text-card-num font-bold text-white tabular-nums leading-none">
                      {String(stats?.total_found ?? 0).padStart(2, '0')}
                    </p>
                  )}
                  <p className="mt-1.5 text-badge font-semibold text-primary-light">Awaiting owners</p>
                </div>
              </div>
            </Link>

            {/* Card 3: AI Matches (White Card) */}
            <Link
              to="/notifications"
              className="group block rounded-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Card hover className="h-full flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-light border border-indigo-200 text-primary">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <span className="rounded-full border border-indigo-200 bg-primary-light px-2.5 py-0.5 text-badge font-semibold text-primary">
                    AI Pairs
                  </span>
                </div>

                <div className="mt-5">
                  <p className="text-caption font-normal text-ink-small">AI Matches</p>
                  {loading ? (
                    <Skeleton className="mt-1 h-9 w-14" />
                  ) : (
                    <p className="mt-1 text-card-num font-bold text-ink-heading tabular-nums leading-none">
                      {String(stats?.potential_matches ?? 0).padStart(2, '0')}
                    </p>
                  )}
                  <p className="mt-1.5 text-badge font-semibold text-ink-small">Candidate matches</p>
                </div>
              </Card>
            </Link>

            {/* Card 4: Recovered Items (White Card + Segmented Progress Bars) */}
            <Link
              to="/my-items"
              className="group block rounded-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Card hover className="h-full flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-recovered-bg border border-cyan-200 text-recovered-text">
                    <CheckCircle className="h-4 w-4" />
                  </span>
                  <span className="rounded-full border border-cyan-200 bg-recovered-bg px-2.5 py-0.5 text-badge font-semibold text-recovered-text">
                    {recoveryPct}%
                  </span>
                </div>

                <div className="mt-5">
                  <p className="text-caption font-normal text-ink-small">Recovered</p>
                  <div className="mt-1 flex items-baseline gap-2">
                    {loading ? (
                      <Skeleton className="h-9 w-14" />
                    ) : (
                      <p className="text-card-num font-bold text-ink-heading tabular-nums leading-none">
                        {String(stats?.recovered_items ?? 0).padStart(2, '0')}
                      </p>
                    )}
                    <span className="text-caption font-normal text-ink-small">
                      / {totalReported}
                    </span>
                  </div>

                  {/* Segmented Meter Bars (Sample Style) */}
                  <div className="mt-3 flex items-center gap-1" aria-hidden="true">
                    {Array.from({ length: 18 }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-3.5 flex-1 rounded-full ${
                          idx < filledBars ? 'bg-recovered-text' : 'bg-line'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </Card>
            </Link>
          </div>

          {/* Wide Bottom Bento Card: Recent Reports */}
          <Card>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-line">
              <div>
                <h2 className="text-section-title font-semibold text-ink-heading">
                  Recent Reports
                </h2>
                <p className="text-caption font-normal text-ink-small mt-0.5">
                  Latest lost and found reports across all accounts
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Inline Pill Switcher (Week/Month/Year style from sample) */}
                <div className="inline-flex rounded-full border border-line bg-page p-1">
                  {(['ALL', 'LOST', 'FOUND'] as const).map((tabOption) => {
                    const active = recentFilter === tabOption
                    const label =
                      tabOption === 'ALL' ? 'All' : tabOption === 'LOST' ? 'Lost' : 'Found'
                    return (
                      <button
                        key={tabOption}
                        type="button"
                        onClick={() => setRecentFilter(tabOption)}
                        className={`min-h-[36px] rounded-full px-3.5 text-badge font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          active
                            ? 'bg-obsidian text-white'
                            : 'text-ink-body hover:text-ink-heading'
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>

                <Link to="/my-items?scope=all">
                  <Button variant="outline" size="sm" className="rounded-full" icon={<ArrowRight className="h-4 w-4" />}>
                    View All
                  </Button>
                </Link>
              </div>
            </div>

            <div className="pt-4">
              {recentError && (
                <div className="flex items-start gap-2 rounded-[10px] bg-lost-bg p-3 text-caption font-normal text-lost-text border border-lost-border">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-lost-text" />
                  <span>Couldn&apos;t load recent reports: {recentError}</span>
                </div>
              )}

              {recentLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-4">
                      <Skeleton className="h-14 w-14 rounded-[10px] shrink-0" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/3" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                      <Skeleton className="h-7 w-20 rounded-full" />
                    </div>
                  ))}
                </div>
              ) : recentItems && recentItems.length > 0 ? (
                <div className="divide-y divide-line">
                  {recentItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                        <Link
                          to={`/items/${item.id}`}
                          className="h-14 w-14 shrink-0 overflow-hidden rounded-[10px] border border-line bg-page focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.item_name}
                              className="h-14 w-14 object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 items-center justify-center text-ink-small">
                              <ImageOff className="h-5 w-5" />
                            </div>
                          )}
                        </Link>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/items/${item.id}`}
                              className="text-item-name font-semibold text-ink-heading hover:text-primary transition-colors break-words"
                            >
                              {item.item_name}
                            </Link>
                            <ReportTypeBadge reportType={item.report_type} />
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-2 text-caption font-normal text-ink-small">
                            <span className="flex items-center gap-1 min-w-0 font-medium text-ink-body">
                              <UserIcon className="h-3.5 w-3.5 text-primary shrink-0" />
                              <span className="truncate max-w-[180px]">
                                Uploaded by {item.reporter_name || 'Community Member'}
                              </span>
                            </span>
                            <span className="text-ink-small">•</span>
                            <span className="flex items-center gap-1 min-w-0">
                              <MapPin className="h-3.5 w-3.5 text-ink-small shrink-0" />
                              <span className="truncate max-w-[180px]">{item.location}</span>
                            </span>
                            <span className="text-ink-small">•</span>
                            <span className="flex items-center gap-1 shrink-0">
                              <Clock className="h-3.5 w-3.5 text-ink-small" />
                              {new Date(item.date_reported).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pl-[70px] sm:pl-0">
                        <StatusBadge status={item.status} size="sm" />
                        {user?.id === item.user_id ? (
                          <Link
                            to={`/matches/${item.id}`}
                            className="inline-flex min-h-[44px] items-center rounded-[10px] border border-line bg-page px-3.5 text-ui-body font-medium text-primary hover:border-indigo-300 hover:bg-primary-light transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            Matches
                          </Link>
                        ) : (
                          <Link
                            to={`/items/${item.id}`}
                            className="inline-flex min-h-[44px] items-center rounded-[10px] border border-line bg-page px-3.5 text-ui-body font-medium text-ink-heading hover:border-slate-300 hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            View Photo
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-page text-ink-small mb-3 border border-line">
                    <Inbox className="h-6 w-6" />
                  </div>
                  <h3 className="text-item-name font-semibold text-ink-heading">No reports yet</h3>
                  <p className="mt-1 text-caption font-normal text-ink-small max-w-xs">
                    Submit a lost or found report to begin matching.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                    <Link to="/report/lost">
                      <Button variant="primary" size="sm">Report Lost Item</Button>
                    </Link>
                    <Link to="/report/found">
                      <Button variant="found" size="sm">Report Found Item</Button>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* RIGHT COLUMN (4 cols — Dark AI Match Summary Bento + Active Pipeline Card) */}
        <div className="lg:col-span-4 space-y-6 min-w-0">
          {/* Dark Obsidian Spotlight Card ("AI Daily Summary" Sample Style) */}
          <div className="rounded-[16px] border border-[#242836] bg-obsidian p-6 text-white shadow-lg flex flex-col justify-between space-y-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-section-title font-semibold text-white">
                AI Match Summary
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-obsidian-card border border-white/10 px-3 py-1 text-badge font-semibold text-slate-200">
                <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                {unreadMatchCount > 0 ? `${unreadMatchCount} Unread` : 'Live'}
              </span>
            </div>

            {/* Big Hero Number */}
            <div className="flex items-center gap-4">
              {loading ? (
                <div className="h-12 w-16 animate-pulse rounded-[10px] bg-white/10" />
              ) : (
                <span className="text-[44px] font-bold tracking-tight text-white tabular-nums leading-none">
                  {String(stats?.potential_matches ?? 0).padStart(2, '0')}
                </span>
              )}
              <p className="text-caption font-normal text-slate-300 leading-snug">
                match candidates detected across your active items
              </p>
            </div>

            {/* AI Insights List */}
            <div className="space-y-3">
              <p className="text-badge font-semibold uppercase tracking-wider text-slate-400">
                AI Match Alerts
              </p>

              {alertsError && (
                <div className="rounded-[10px] bg-rose-950/60 border border-rose-500/30 p-3 text-caption font-normal text-rose-200">
                  Couldn&apos;t load alerts: {alertsError}
                </div>
              )}

              {alertsLoading ? (
                <div className="space-y-2.5">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-16 w-full animate-pulse rounded-[12px] bg-obsidian-card" />
                  ))}
                </div>
              ) : matchAlerts.length > 0 ? (
                <div className="space-y-2.5">
                  {matchAlerts.map((alert) => {
                    const dotColor =
                      alert.match_status === 'CONFIRMED'
                        ? 'bg-emerald-400'
                        : alert.match_status === 'REJECTED'
                        ? 'bg-rose-400'
                        : 'bg-indigo-400'
                    return (
                      <Link
                        key={alert.id}
                        to={
                          alert.target_item_id
                            ? `/matches/${alert.target_item_id}`
                            : '/notifications'
                        }
                        className="group flex items-start justify-between gap-3 rounded-[12px] bg-obsidian-card border border-white/10 p-3.5 hover:bg-[#272C3A] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[10px] border border-white/10 bg-[#14161D] flex items-center justify-center">
                            {alert.image_url ? (
                              <img
                                src={alert.image_url}
                                alt=""
                                className="h-14 w-14 object-cover"
                              />
                            ) : (
                              <Sparkles className="h-5 w-5 text-indigo-400" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-2">
                              <span className={`mt-2 h-2 w-2 rounded-full shrink-0 ${dotColor}`} />
                              <p className="text-item-name font-semibold text-white line-clamp-2 leading-snug">
                                {formatMatchAlertTitle(alert.title, alert.message)}
                              </p>
                            </div>
                            <p className="mt-1 pl-4 text-badge font-semibold text-slate-300">
                              {getMatchStatusLabel(alert.match_status)}
                            </p>
                          </div>
                        </div>

                        <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform mt-1" />
                      </Link>
                    )
                  })}
                </div>
              ) : (
                <div className="rounded-[12px] bg-obsidian-card border border-white/10 p-4 text-caption font-normal text-slate-300">
                  No match alerts yet. New high-confidence matches will appear here automatically.
                </div>
              )}
            </div>

            {/* Bottom Action Buttons (White Pill + Dark Pill matching sample) */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link to="/notifications" className="flex-1 min-w-[140px]">
                <span className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-full bg-surface px-4 text-ui-body font-medium text-obsidian hover:bg-primary-light hover:text-primary transition-colors">
                  Review Alerts
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
              <Link to="/my-items">
                <span className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-white/15 bg-obsidian-card px-4 text-ui-body font-medium text-white hover:bg-[#272C3A] transition-colors">
                  View reports
                </span>
              </Link>
            </div>
          </div>

          {/* Bottom Right White Bento Card ("Active Pipeline" matching ER Wait Time dot/bar card) */}
          <Card>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-section-title font-semibold text-ink-heading">
                Active Pipeline
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-page px-2.5 py-0.5 text-badge font-semibold text-ink-body">
                <span className="h-2 w-2 rounded-full bg-found-text" />
                Real-time
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2.5">
              {recentLoading ? (
                <Skeleton className="h-9 w-16" />
              ) : (
                <span className="text-card-num font-bold text-ink-heading tabular-nums leading-none">
                  {String(allItems?.length ?? 0).padStart(2, '0')}
                </span>
              )}
              <span className="text-caption font-normal text-ink-small">
                total reports tracked
              </span>
            </div>

            {/* 4-Stage Visual Dot Matrix Breakdown */}
            <div className="mt-6 grid grid-cols-4 gap-3 pt-4 border-t border-line">
              {pipelineCounts.map((stage) => {
                const activeDots =
                  stage.count === 0
                    ? 0
                    : Math.max(1, Math.min(5, Math.round((stage.count / maxPipelineCount) * 5)))
                return (
                  <div key={stage.label} className="flex flex-col items-center gap-2">
                    <div className="flex flex-col-reverse gap-1.5 h-20 justify-start">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-2.5 w-6 rounded-full ${
                            idx < activeDots ? stage.tone : 'bg-line'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="text-center">
                      <p className="text-item-name font-semibold text-ink-heading tabular-nums">
                        {stage.count}
                      </p>
                      <p className="text-badge font-semibold text-ink-small">{stage.label}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
