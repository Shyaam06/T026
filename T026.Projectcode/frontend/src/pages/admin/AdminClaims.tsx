import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ClipboardCheck,
  AlertCircle,
  ImageOff,
  Inbox,
  ArrowRight,
  Lock,
} from 'lucide-react'
import { api } from '@/services/api'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { ReportTypeBadge, StatusBadge } from '@/components/StatusBadge'
import type { AdminClaimSummary, ClaimStatus } from '@/types'

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function claimStatusBadge(status: ClaimStatus) {
  if (status === 'APPROVED') {
    return (
      <Badge variant="success" dot>
        Approved
      </Badge>
    )
  }
  if (status === 'REJECTED') {
    return (
      <Badge variant="danger" dot>
        Rejected
      </Badge>
    )
  }
  return (
    <Badge variant="warning" dot>
      Pending Review
    </Badge>
  )
}

export default function AdminClaims() {
  const [searchParams] = useSearchParams()
  const [statusFilter, setStatusFilter] = useState<string>(
    () => searchParams.get('status') || 'ALL'
  )
  const [claims, setClaims] = useState<AdminClaimSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchClaims = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get<AdminClaimSummary[]>('/admin/claims', {
        params: { status: statusFilter },
      })
      setClaims(res.data || [])
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load claims queue.')
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    void fetchClaims()
  }, [fetchClaims])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-badge font-semibold uppercase tracking-wider text-primary">
            Ownership Verification
          </p>
          <h1 className="mt-1 text-page-title font-bold tracking-tight text-ink-heading">
            Claims Queue
          </h1>
          <p className="mt-1 text-ui-body font-medium text-ink-small">
            Open an individual claim to inspect the reported item alongside the claimant&apos;s proof.
          </p>
        </div>
        <Badge variant="outline" size="md" icon={<Lock className="h-4 w-4 text-primary" />}>
          Proof restricted to claim page
        </Badge>
      </div>

      {/* Status Filter */}
      <Card>
        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((status) => {
            const active = statusFilter === status
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`min-h-[44px] rounded-[10px] border px-4 text-ui-body font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? 'border-primary bg-primary text-white'
                    : 'border-line bg-surface text-ink-body hover:bg-page'
                }`}
              >
                {status === 'ALL'
                  ? 'All Claims'
                  : status.charAt(0) + status.slice(1).toLowerCase()}
              </button>
            )
          })}
        </div>
      </Card>

      {error && (
        <Card className="border-lost-border bg-lost-bg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-lost-text shrink-0 mt-0.5" />
              <div>
                <p className="text-item-name font-semibold text-lost-text">
                  Could not load claims
                </p>
                <p className="text-caption font-normal text-ink-body mt-0.5">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => void fetchClaims()}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-24 rounded-[16px]" />
          ))}
        </div>
      ) : claims.length === 0 ? (
        <Card className="py-12 text-center">
          <Inbox className="mx-auto h-10 w-10 text-ink-small" />
          <h2 className="mt-3 text-section-title font-semibold text-ink-heading">
            No claims in this view
          </h2>
          <p className="mt-1 text-caption font-normal text-ink-small">
            Switch the status filter above or check back once users submit ownership proofs.
          </p>
        </Card>
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="divide-y divide-line">
            {claims.map((claim) => (
              <div
                key={claim.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-page/60 transition-colors"
              >
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  {claim.item_image_url ? (
                    <img
                      src={claim.item_image_url}
                      alt={claim.item_name}
                      className="h-14 w-14 shrink-0 rounded-[10px] object-cover border border-line"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[10px] border border-line bg-page text-ink-small">
                      <ImageOff className="h-5 w-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {claimStatusBadge(claim.status)}
                      <ReportTypeBadge reportType={claim.item_report_type} />
                      <StatusBadge status={claim.item_status} />
                    </div>

                    <p className="text-item-name font-semibold text-ink-heading truncate">
                      {claim.item_name}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption font-normal text-ink-small">
                      <span>
                        Claimant:{' '}
                        <Link
                          to={`/admin/users/${claim.claimant_id}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {claim.claimant_name}
                        </Link>
                      </span>
                      <span>
                        Reporter:{' '}
                        <Link
                          to={`/admin/users/${claim.reporter_id}`}
                          className="font-medium text-ink-heading hover:underline"
                        >
                          {claim.reporter_name}
                        </Link>
                      </span>
                      <span>Submitted {formatDate(claim.created_at)}</span>
                    </div>
                  </div>
                </div>

                <Link to={`/admin/claims/${claim.id}`} className="shrink-0">
                  <Button
                    variant={claim.status === 'PENDING' ? 'primary' : 'outline'}
                    size="sm"
                    icon={<ClipboardCheck className="h-4 w-4" />}
                  >
                    {claim.status === 'PENDING' ? 'Review Proof' : 'View Decision'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
