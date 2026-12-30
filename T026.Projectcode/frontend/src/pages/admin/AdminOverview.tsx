import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  Search,
  PackageCheck,
  Sparkles,
  CheckCircle2,
  Clock,
  TrendingUp,
  RefreshCw,
  AlertCircle,
  MapPin,
  Tag,
  BarChart3,
  Inbox,
} from 'lucide-react'
import { api } from '@/services/api'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { Badge } from '@/components/ui/Badge'
import type { AdminOverview as AdminOverviewData } from '@/types'

export default function AdminOverview() {
  const [data, setData] = useState<AdminOverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchOverview = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get<AdminOverviewData>('/admin/overview')
      setData(res.data)
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Could not load admin overview metrics.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchOverview()
  }, [fetchOverview])

  const maxWeeklyVal = data
    ? Math.max(1, ...data.reports_per_week.flatMap((w) => [w.lost, w.found]))
    : 1
  const maxLocationVal = data
    ? Math.max(1, ...data.top_locations.map((loc) => loc.count))
    : 1
  const maxCategoryVal = data
    ? Math.max(1, ...data.most_lost_categories.map((cat) => cat.count))
    : 1

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-badge font-semibold uppercase tracking-wider text-primary">
            Admin Overview
          </p>
          <h1 className="mt-1 text-page-title font-bold tracking-tight text-ink-heading">
            Platform Health &amp; Metrics
          </h1>
          <p className="mt-1 text-ui-body font-medium text-ink-small">
            Real-time counts across user accounts, reports, AI matches, claims, and recoveries.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          loading={loading}
          onClick={() => void fetchOverview()}
          icon={<RefreshCw className="h-4 w-4" />}
        >
          Refresh Metrics
        </Button>
      </div>

      {error && (
        <Card className="border-lost-border bg-lost-bg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-lost-text shrink-0 mt-0.5" />
              <div>
                <p className="text-item-name font-semibold text-lost-text">
                  Failed to load overview
                </p>
                <p className="text-caption font-normal text-ink-body mt-0.5">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => void fetchOverview()}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {/* 7 Real KPI Stat Cards */}
      {loading && !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 7 }).map((_, idx) => (
            <Skeleton key={idx} className="h-36 rounded-[16px]" />
          ))}
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <Link to="/admin/users" className="block focus-visible:outline-none">
              <Card hover className="h-full">
                <div className="flex items-center justify-between">
                  <span className="text-caption font-semibold text-ink-small">Total Users</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-primary-light text-primary">
                    <Users className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-4 text-card-num font-bold text-ink-heading leading-none">
                  {data.total_users}
                </p>
                <p className="mt-2 text-caption font-normal text-ink-small">
                  Registered accounts
                </p>
              </Card>
            </Link>

            <Link to="/admin/items?report_type=LOST" className="block focus-visible:outline-none">
              <Card hover className="h-full">
                <div className="flex items-center justify-between">
                  <span className="text-caption font-semibold text-ink-small">Lost Reports</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-lost-bg text-lost-text border border-lost-border">
                    <Search className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-4 text-card-num font-bold text-ink-heading leading-none">
                  {data.total_lost}
                </p>
                <p className="mt-2 text-caption font-normal text-ink-small">
                  Total lost submissions
                </p>
              </Card>
            </Link>

            <Link to="/admin/items?report_type=FOUND" className="block focus-visible:outline-none">
              <Card hover className="h-full">
                <div className="flex items-center justify-between">
                  <span className="text-caption font-semibold text-ink-small">Found Reports</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-found-bg text-found-text border border-found-border">
                    <PackageCheck className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-4 text-card-num font-bold text-ink-heading leading-none">
                  {data.total_found}
                </p>
                <p className="mt-2 text-caption font-normal text-ink-small">
                  Total found submissions
                </p>
              </Card>
            </Link>

            <Link to="/admin/insights" className="block focus-visible:outline-none">
              <Card hover className="h-full">
                <div className="flex items-center justify-between">
                  <span className="text-caption font-semibold text-ink-small">AI Matches</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-primary-light text-primary">
                    <Sparkles className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-4 text-card-num font-bold text-ink-heading leading-none">
                  {data.total_matches}
                </p>
                <p className="mt-2 text-caption font-normal text-ink-small">
                  Generated candidate pairs
                </p>
              </Card>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <Link to="/admin/items?status=RECOVERED" className="block focus-visible:outline-none">
              <Card hover className="h-full">
                <div className="flex items-center justify-between">
                  <span className="text-caption font-semibold text-ink-small">
                    Recovered Items
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-recovered-bg text-recovered-text border border-cyan-200">
                    <CheckCircle2 className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-4 text-card-num font-bold text-ink-heading leading-none">
                  {data.total_recovered}
                </p>
                <p className="mt-2 text-caption font-normal text-ink-small">
                  Successfully returned to owners
                </p>
              </Card>
            </Link>

            <Link to="/admin/claims?status=PENDING" className="block focus-visible:outline-none">
              <Card hover className="h-full">
                <div className="flex items-center justify-between">
                  <span className="text-caption font-semibold text-ink-small">Pending Claims</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-amber-50 text-amber-800 border border-amber-200">
                    <Clock className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-4 text-card-num font-bold text-ink-heading leading-none">
                  {data.pending_claims}
                </p>
                <p className="mt-2 text-caption font-normal text-ink-small">
                  Ownership proofs awaiting review
                </p>
              </Card>
            </Link>

            <Card className="h-full sm:col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between">
                <span className="text-caption font-semibold text-ink-small">Recovery Rate</span>
                <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-primary-light text-primary">
                  <TrendingUp className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-4 text-card-num font-bold text-ink-heading leading-none">
                {data.recovery_rate.toFixed(1)}%
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, data.recovery_rate))}%` }}
                />
              </div>
            </Card>
          </div>

          {/* Reports Per Week Chart */}
          <Card>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary-light text-primary">
                  <BarChart3 className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="text-section-title font-semibold text-ink-heading">
                    Reports Per Week
                  </h2>
                  <p className="text-caption font-normal text-ink-small">
                    Weekly volume of Lost vs Found reports over the last 8 weeks
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="danger" dot>
                  Lost
                </Badge>
                <Badge variant="success" dot>
                  Found
                </Badge>
              </div>
            </div>

            {data.reports_per_week.length === 0 ? (
              <div className="py-12 text-center">
                <Inbox className="mx-auto h-8 w-8 text-ink-small" />
                <p className="mt-2 text-ui-body font-medium text-ink-small">
                  No weekly report activity recorded yet.
                </p>
              </div>
            ) : (
              <div className="pt-6 overflow-x-auto">
                <div className="min-w-[520px] grid grid-cols-8 gap-3 items-end">
                  {data.reports_per_week.map((week) => {
                    const lostPct = Math.round((week.lost / maxWeeklyVal) * 100)
                    const foundPct = Math.round((week.found / maxWeeklyVal) * 100)
                    return (
                      <div key={week.week_start} className="flex flex-col items-center gap-2">
                        <div className="text-badge font-semibold text-ink-small">
                          {week.lost + week.found}
                        </div>
                        <div className="h-40 w-full flex items-end justify-center gap-1.5 rounded-[10px] bg-page px-2 pt-3 pb-1 border border-line">
                          <div
                            title={`${week.lost} lost`}
                            className="w-3.5 rounded-t bg-lost-text transition-all duration-300"
                            style={{
                              height: `${week.lost > 0 ? Math.max(8, lostPct) : 0}%`,
                            }}
                          />
                          <div
                            title={`${week.found} found`}
                            className="w-3.5 rounded-t bg-found-text transition-all duration-300"
                            style={{
                              height: `${week.found > 0 ? Math.max(8, foundPct) : 0}%`,
                            }}
                          />
                        </div>
                        <span className="text-badge font-semibold text-ink-small text-center">
                          {week.week_label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </Card>

          {/* Top Locations & Most Lost Categories */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <div className="flex items-center gap-2.5 pb-4 border-b border-line">
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary-light text-primary">
                  <MapPin className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="text-section-title font-semibold text-ink-heading">
                    Top Locations
                  </h2>
                  <p className="text-caption font-normal text-ink-small">
                    Hotspots with the most lost or found reports
                  </p>
                </div>
              </div>

              {data.top_locations.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-ui-body font-medium text-ink-small">
                    No location data available yet.
                  </p>
                </div>
              ) : (
                <div className="pt-5 space-y-4">
                  {data.top_locations.map((loc) => {
                    const widthPct = Math.round((loc.count / maxLocationVal) * 100)
                    return (
                      <div key={loc.location} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-ui-body font-medium text-ink-heading truncate">
                            {loc.location}
                          </span>
                          <span className="text-caption font-semibold text-ink-body shrink-0">
                            {loc.count} reports
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${Math.max(6, widthPct)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>

            <Card>
              <div className="flex items-center gap-2.5 pb-4 border-b border-line">
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-lost-bg text-lost-text border border-lost-border">
                  <Tag className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="text-section-title font-semibold text-ink-heading">
                    Most Lost Item Types
                  </h2>
                  <p className="text-caption font-normal text-ink-small">
                    Categories ranked by lost item frequency
                  </p>
                </div>
              </div>

              {data.most_lost_categories.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-ui-body font-medium text-ink-small">
                    No lost items recorded yet.
                  </p>
                </div>
              ) : (
                <div className="pt-5 space-y-4">
                  {data.most_lost_categories.map((cat) => {
                    const widthPct = Math.round((cat.count / maxCategoryVal) * 100)
                    return (
                      <div key={cat.category} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-ui-body font-medium text-ink-heading truncate">
                            {cat.category}
                          </span>
                          <span className="text-caption font-semibold text-ink-body shrink-0">
                            {cat.count} lost
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-lost-text transition-all duration-300"
                            style={{ width: `${Math.max(6, widthPct)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>
          </div>
        </>
      ) : null}
    </div>
  )
}
