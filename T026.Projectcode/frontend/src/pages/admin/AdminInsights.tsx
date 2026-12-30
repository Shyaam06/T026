import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  RefreshCw,
  ShieldAlert,
  Award,
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
} from 'lucide-react'
import { api } from '@/services/api'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import type { AdminInsights as AdminInsightsData } from '@/types'

export default function AdminInsights() {
  const [data, setData] = useState<AdminInsightsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchInsights = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get<AdminInsightsData>('/admin/insights')
      setData(res.data)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load admin insights.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchInsights()
  }, [fetchInsights])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-badge font-semibold uppercase tracking-wider text-primary">
            Moderation Signals &amp; Trends
          </p>
          <h1 className="mt-1 text-page-title font-bold tracking-tight text-ink-heading">
            Insights
          </h1>
          <p className="mt-1 text-ui-body font-medium text-ink-small">
            Surface accounts flagged as &ldquo;Needs review&rdquo; (never auto-blocked), top finders,
            and match outcomes.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          loading={loading}
          onClick={() => void fetchInsights()}
          icon={<RefreshCw className="h-4 w-4" />}
        >
          Refresh
        </Button>
      </div>

      {error && (
        <Card className="border-lost-border bg-lost-bg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-lost-text shrink-0 mt-0.5" />
              <div>
                <p className="text-item-name font-semibold text-lost-text">
                  Could not load insights
                </p>
                <p className="text-caption font-normal text-ink-body mt-0.5">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => void fetchInsights()}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {loading && !data ? (
        <div className="space-y-5">
          <Skeleton className="h-40 rounded-[16px]" />
          <Skeleton className="h-64 rounded-[16px]" />
        </div>
      ) : data ? (
        <>
          {/* Match Outcomes Summary */}
          <Card>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary-light text-primary">
                  <Sparkles className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="text-section-title font-semibold text-ink-heading">
                    AI Match Outcomes
                  </h2>
                  <p className="text-caption font-normal text-ink-small">
                    Breakdown of user confirmations vs rejections across all generated matches
                  </p>
                </div>
              </div>
              <Badge variant="primary" size="md">
                {data.match_outcomes.confirmation_rate.toFixed(1)}% confirmed rate
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5">
              <div className="rounded-[12px] border border-line bg-page p-4">
                <p className="text-caption font-normal text-ink-small">Total Matches</p>
                <p className="mt-2 text-card-num font-bold text-ink-heading leading-none">
                  {data.match_outcomes.total_matches}
                </p>
              </div>
              <div className="rounded-[12px] border border-found-border bg-found-bg p-4">
                <div className="flex items-center justify-between">
                  <p className="text-caption font-semibold text-found-text">Confirmed</p>
                  <CheckCircle2 className="h-4 w-4 text-found-text" />
                </div>
                <p className="mt-2 text-card-num font-bold text-found-text leading-none">
                  {data.match_outcomes.confirmed_matches}
                </p>
              </div>
              <div className="rounded-[12px] border border-lost-border bg-lost-bg p-4">
                <div className="flex items-center justify-between">
                  <p className="text-caption font-semibold text-lost-text">Rejected</p>
                  <XCircle className="h-4 w-4 text-lost-text" />
                </div>
                <p className="mt-2 text-card-num font-bold text-lost-text leading-none">
                  {data.match_outcomes.rejected_matches}
                </p>
              </div>
              <div className="rounded-[12px] border border-indigo-200 bg-primary-light p-4">
                <div className="flex items-center justify-between">
                  <p className="text-caption font-semibold text-primary">Pending Potential</p>
                  <Clock className="h-4 w-4 text-primary" />
                </div>
                <p className="mt-2 text-card-num font-bold text-primary leading-none">
                  {data.match_outcomes.potential_matches}
                </p>
              </div>
            </div>
          </Card>

          {/* Flagged Accounts (Manual Review Only) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-line">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-amber-50 text-amber-800 border border-amber-200">
                    <ShieldAlert className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h2 className="text-section-title font-semibold text-ink-heading">
                      Repeated Rejected Claims
                    </h2>
                    <p className="text-caption font-normal text-ink-small">
                      Users with 2 or more rejected ownership claims
                    </p>
                  </div>
                </div>
              </div>

              {data.high_rejected_claim_users.length === 0 ? (
                <p className="py-10 text-center text-caption font-normal text-ink-small">
                  No users currently flagged for repeated claim rejections.
                </p>
              ) : (
                <div className="pt-4 space-y-3">
                  {data.high_rejected_claim_users.map((flagged) => (
                    <div
                      key={flagged.user_id}
                      className="rounded-[12px] border border-line bg-page p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-item-name font-semibold text-ink-heading truncate">
                            {flagged.full_name}
                          </p>
                          <Badge variant="warning" dot>
                            {flagged.label}
                          </Badge>
                          {flagged.is_blocked && <Badge variant="danger">Blocked</Badge>}
                        </div>
                        <p className="text-caption font-normal text-ink-small truncate">
                          {flagged.email}
                        </p>
                        <p className="text-caption font-medium text-ink-body">{flagged.detail}</p>
                      </div>

                      <Link to={`/admin/users/${flagged.user_id}`} className="shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<ExternalLink className="h-4 w-4" />}
                        >
                          Review
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-line">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-amber-50 text-amber-800 border border-amber-200">
                    <ShieldAlert className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h2 className="text-section-title font-semibold text-ink-heading">
                      High Daily Report Activity
                    </h2>
                    <p className="text-caption font-normal text-ink-small">
                      Users who submitted 3 or more reports in a single day
                    </p>
                  </div>
                </div>
              </div>

              {data.high_daily_report_users.length === 0 ? (
                <p className="py-10 text-center text-caption font-normal text-ink-small">
                  No unusual single-day reporting spikes detected.
                </p>
              ) : (
                <div className="pt-4 space-y-3">
                  {data.high_daily_report_users.map((flagged) => (
                    <div
                      key={flagged.user_id}
                      className="rounded-[12px] border border-line bg-page p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-item-name font-semibold text-ink-heading truncate">
                            {flagged.full_name}
                          </p>
                          <Badge variant="warning" dot>
                            {flagged.label}
                          </Badge>
                          {flagged.is_blocked && <Badge variant="danger">Blocked</Badge>}
                        </div>
                        <p className="text-caption font-normal text-ink-small truncate">
                          {flagged.email}
                        </p>
                        <p className="text-caption font-medium text-ink-body">{flagged.detail}</p>
                      </div>

                      <Link to={`/admin/users/${flagged.user_id}`} className="shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<ExternalLink className="h-4 w-4" />}
                        >
                          Review
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Top Finders */}
          <Card>
            <div className="flex items-center gap-2.5 pb-4 border-b border-line">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-found-bg text-found-text border border-found-border">
                <Award className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="text-section-title font-semibold text-ink-heading">Top Finders</h2>
                <p className="text-caption font-normal text-ink-small">
                  Community members contributing the most found item reports and returns
                </p>
              </div>
            </div>

            {data.top_finders.length === 0 ? (
              <p className="py-10 text-center text-caption font-normal text-ink-small">
                No found item reports recorded yet.
              </p>
            ) : (
              <div className="pt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.top_finders.map((finder, idx) => (
                  <div
                    key={finder.user_id}
                    className="rounded-[12px] border border-line bg-page p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-badge font-semibold text-primary">#{idx + 1}</span>
                        <p className="text-item-name font-semibold text-ink-heading truncate">
                          {finder.full_name}
                        </p>
                        <p className="text-caption font-normal text-ink-small truncate">
                          {finder.email}
                        </p>
                      </div>
                      <Link to={`/admin/users/${finder.user_id}`} className="shrink-0">
                        <Button variant="outline" size="sm">
                          View
                        </Button>
                      </Link>
                    </div>
                    <div className="flex items-center justify-between border-t border-line pt-3 text-caption font-normal">
                      <span className="text-ink-body">
                        <strong className="text-ink-heading">{finder.found_reports}</strong> found
                      </span>
                      <Badge variant="info">{finder.recovered_found_items} recovered</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      ) : null}
    </div>
  )
}
