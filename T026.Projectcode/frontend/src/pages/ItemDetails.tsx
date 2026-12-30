import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ImageOff,
  Loader2,
  MapPin,
  Calendar,
  Sparkles,
  Tag,
  ShieldCheck,
  CheckCircle2,
  Check,
  X,
  User as UserIcon,
} from 'lucide-react'
import { AppLayout } from '@/layouts/AppLayout'
import { ReportTypeBadge, StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { api } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import type { Item, ItemStatus, Claim } from '@/types'

const STATUS_OPTIONS: { value: ItemStatus; label: string; desc: string }[] = [
  { value: 'ACTIVE', label: 'Active', desc: 'Item is actively lost/found and open for matching' },
  { value: 'MATCHED', label: 'Matched', desc: 'Match identified and being verified' },
  { value: 'CLAIMED', label: 'Claimed', desc: 'Owner has verified ownership' },
  { value: 'RECOVERED', label: 'Recovered', desc: 'Item returned successfully' },
  { value: 'CLOSED', label: 'Closed', desc: 'Report resolved or cancelled' },
]

export default function ItemDetails() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [item, setItem] = useState<Item | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [statusSuccess, setStatusSuccess] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)

  const [claims, setClaims] = useState<Claim[]>([])
  const [loadingClaims, setLoadingClaims] = useState(false)
  const [claimActionId, setClaimActionId] = useState<string | null>(null)
  const [claimActionMsg, setClaimActionMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)
    setError(null)
    setNotFound(false)

    api
      .get<Item>(`/items/${id}`)
      .then((res) => {
        if (!cancelled) setItem(res.data)
      })
      .catch((err) => {
        if (cancelled) return
        const message: string = err?.message ?? ''
        if (message.toLowerCase().includes('not found')) {
          setNotFound(true)
        } else {
          setError(message || 'Something went wrong.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (!item || !user || item.user_id !== user.id) return

    let cancelled = false
    setLoadingClaims(true)
    api
      .get<Claim[]>(`/claims/item/${item.id}`)
      .then((res) => {
        if (!cancelled) setClaims(res.data || [])
      })
      .catch((err) => {
        console.warn('Could not load claims:', err?.message)
      })
      .finally(() => {
        if (!cancelled) setLoadingClaims(false)
      })

    return () => {
      cancelled = true
    }
  }, [item, user])

  async function handleStatusChange(newStatus: ItemStatus) {
    if (!item) return
    setStatusError(null)
    setStatusSuccess(false)
    setUpdatingStatus(true)
    try {
      const res = await api.patch<Item>(`/items/${item.id}/status`, { status: newStatus })
      setItem(res.data)
      setStatusSuccess(true)
      setTimeout(() => setStatusSuccess(false), 3000)
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Could not update status.')
    } finally {
      setUpdatingStatus(false)
    }
  }

  async function handleApproveClaim(claimId: string) {
    setClaimActionId(claimId)
    setClaimActionMsg(null)
    try {
      const res = await api.patch<Claim>(`/claims/${claimId}/approve`)
      setClaims((prev) => prev.map((c) => (c.id === claimId ? res.data : c)))
      if (item) setItem({ ...item, status: 'RECOVERED' })
      setClaimActionMsg('Claim approved! Item marked as Recovered.')
      setTimeout(() => setClaimActionMsg(null), 4000)
    } catch (err: any) {
      setClaimActionMsg(err?.message || 'Failed to approve claim.')
    } finally {
      setClaimActionId(null)
    }
  }

  async function handleRejectClaim(claimId: string) {
    setClaimActionId(claimId)
    setClaimActionMsg(null)
    try {
      const res = await api.patch<Claim>(`/claims/${claimId}/reject`)
      setClaims((prev) => prev.map((c) => (c.id === claimId ? res.data : c)))
      setClaimActionMsg('Claim declined.')
      setTimeout(() => setClaimActionMsg(null), 4000)
    } catch (err: any) {
      setClaimActionMsg(err?.message || 'Failed to decline claim.')
    } finally {
      setClaimActionId(null)
    }
  }

  const isOwner = !!item && !!user && item.user_id === user.id
  const isLost = item?.report_type === 'LOST'

  return (
    <AppLayout>
      <div className="w-full space-y-6 pb-12">
        {/* Breadcrumb / Back button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate(-1)}
            className="-ml-2"
            icon={<ArrowLeft className="h-4 w-4" />}
          >
            Back to Reports
          </Button>

          {item && (
            <div className="flex flex-wrap items-center gap-2">
              <ReportTypeBadge reportType={item.report_type} />
              <StatusBadge status={item.status} size="sm" />
            </div>
          )}
        </div>

        {/* Loading View */}
        {loading ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Skeleton className="h-96 w-full rounded-[16px]" />
            </div>
            <div className="lg:col-span-6 space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          </div>
        ) : notFound ? (
          <EmptyState
            icon={<AlertCircle className="h-8 w-8 text-amber-700" />}
            title="Report Not Found"
            description="This item report could not be found. It may have been removed or the link is invalid."
            action={
              <Link to="/my-items">
                <Button size="md">Back to My Reports</Button>
              </Link>
            }
          />
        ) : error ? (
          <div className="flex items-start gap-3 rounded-[16px] border border-lost-border bg-lost-bg p-4 text-ui-body text-lost-text">
            <AlertCircle className="h-5 w-5 shrink-0 text-lost-text mt-0.5" />
            <div>
              <p className="font-semibold">Unable to load item details</p>
              <p className="text-caption font-normal text-lost-text mt-0.5">{error}</p>
            </div>
          </div>
        ) : item ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column: Image & Matches Card (5 cols) */}
            <div className="lg:col-span-5 space-y-6 min-w-0">
              <Card>
                <div className="relative h-72 sm:h-80 w-full overflow-hidden rounded-[10px] border border-line bg-page flex items-center justify-center">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.item_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-ink-small">
                      <ImageOff className="h-12 w-12 stroke-[1.5]" />
                      <span className="text-caption font-normal mt-2">No photo attached</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-2 text-caption font-normal text-ink-small">
                  <span className="flex items-center gap-1.5 font-medium text-ink-heading">
                    <UserIcon className="h-4 w-4 text-primary" />
                    Uploaded by {item.reporter_name || 'Community Member'}
                  </span>
                  <span>ID: {item.id.slice(0, 8)}...</span>
                </div>
              </Card>

              {/* Match CTA Link (Owner) or Community Attribution Note */}
              {isOwner ? (
                <Card>
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    <h2 className="text-section-title font-semibold text-ink-heading">Matches Hub</h2>
                  </div>
                  <p className="text-ui-body font-medium text-ink-small leading-relaxed">
                    Check potential matches filed for this {isLost ? 'lost' : 'found'} report.
                  </p>
                  <div className="mt-5">
                    <Link to={`/matches/${item.id}`} className="block">
                      <Button size="md" className="w-full" icon={<Sparkles className="h-4 w-4" />}>
                        View Matches
                      </Button>
                    </Link>
                  </div>
                </Card>
              ) : (
                <Card>
                  <div className="flex items-center gap-2 mb-2">
                    <UserIcon className="h-5 w-5 text-primary" />
                    <h2 className="text-section-title font-semibold text-ink-heading">
                      Uploaded By
                    </h2>
                  </div>
                  <p className="text-ui-body font-semibold text-ink-heading">
                    {item.reporter_name || 'Community Member'}
                  </p>
                  <p className="mt-1 text-caption font-normal text-ink-small leading-relaxed">
                    Report a matching {isLost ? 'found' : 'lost'} item to trigger AI matching and ownership verification.
                  </p>
                  <div className="mt-4">
                    <Link to={isLost ? '/report/found' : '/report/lost'} className="block">
                      <Button size="md" variant={isLost ? 'found' : 'primary'} className="w-full">
                        {isLost ? 'I Found This Item' : 'This Might Be Mine'}
                      </Button>
                    </Link>
                  </div>
                </Card>
              )}
            </div>

            {/* Right Column: Metadata & Status Controls (7 cols) */}
            <div className="lg:col-span-7 space-y-6 min-w-0">
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <Badge variant="default" size="sm" icon={<Tag className="h-3.5 w-3.5 text-ink-small" />}>
                        {item.category}
                      </Badge>
                      <span className="text-caption text-ink-small">•</span>
                      <span className="text-caption font-normal text-ink-small">
                        Reported {new Date(item.created_at).toLocaleDateString()}
                      </span>
                      <span className="text-caption text-ink-small">•</span>
                      <span className="inline-flex items-center gap-1 text-caption font-medium text-ink-body">
                        <UserIcon className="h-3.5 w-3.5 text-primary" />
                        {item.reporter_name || 'Community Member'}
                      </span>
                    </div>

                    <h1 className="text-page-title font-bold text-ink-heading tracking-tight leading-tight break-words">
                      {item.item_name}
                    </h1>
                  </div>

                  <StatusBadge status={item.status} size="md" />
                </div>

                {/* Description */}
                <div className="mt-5 space-y-2">
                  <h2 className="text-section-title font-semibold text-ink-heading">
                    Item Description
                  </h2>
                  <div className="rounded-[10px] bg-page p-4 border border-line text-ui-body font-medium text-ink-body leading-relaxed whitespace-pre-wrap">
                    {item.description}
                  </div>
                </div>

                {/* Location & Date Details */}
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-[10px] border border-line bg-page p-4">
                    <div className="flex items-center gap-2 text-badge font-semibold text-ink-small uppercase tracking-wider mb-1">
                      <MapPin className="h-4 w-4 text-primary" />
                      <span>{isLost ? 'Last Seen Location' : 'Found Location'}</span>
                    </div>
                    <p className="text-ui-body font-medium text-ink-heading break-words">{item.location}</p>
                  </div>

                  <div className="rounded-[10px] border border-line bg-page p-4">
                    <div className="flex items-center gap-2 text-badge font-semibold text-ink-small uppercase tracking-wider mb-1">
                      <Calendar className="h-4 w-4 text-primary" />
                      <span>Date {isLost ? 'Lost' : 'Found'}</span>
                    </div>
                    <p className="text-ui-body font-medium text-ink-heading">
                      {new Date(item.date_reported).toLocaleDateString(undefined, {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                </div>

                {/* Owner Status Management Panel */}
                {isOwner && (
                  <div className="mt-7 border-t border-line pt-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <label className="text-item-name font-semibold text-ink-heading flex items-center gap-2">
                        <ShieldCheck className="h-5 w-5 text-found-text" />
                        Report Status Management
                      </label>
                      <span className="text-caption font-normal text-ink-small">Owner Controls</span>
                    </div>

                    <p className="text-caption font-normal text-ink-small mb-3">
                      Update the status as your item moves from active search to recovery.
                    </p>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      <select
                        value={item.status}
                        disabled={updatingStatus}
                        onChange={(e) => handleStatusChange(e.target.value as ItemStatus)}
                        className="w-full min-w-0 min-h-[44px] rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-ui-body font-medium text-ink-heading focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60 cursor-pointer"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label} — {opt.desc}
                          </option>
                        ))}
                      </select>

                      {updatingStatus && (
                        <div className="flex items-center gap-1.5 text-caption font-normal text-ink-small shrink-0">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Updating...</span>
                        </div>
                      )}

                      {statusSuccess && (
                        <div className="flex items-center gap-1.5 text-caption font-normal text-found-text shrink-0">
                          <CheckCircle2 className="h-4 w-4 text-found-text" />
                          <span>Status updated!</span>
                        </div>
                      )}
                    </div>

                    {statusError && (
                      <p className="mt-2 text-caption font-normal text-lost-text">{statusError}</p>
                    )}
                  </div>
                )}
              </Card>

              {/* Ownership Verification Claims Management (for Owner) */}
              {isOwner && (
                <Card>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-primary" />
                      <h2 className="text-section-title font-semibold text-ink-heading">
                        Ownership Claims ({claims.length})
                      </h2>
                    </div>
                    <Badge variant="default" size="sm">
                      {claims.filter((c) => c.status === 'PENDING').length} Pending Review
                    </Badge>
                  </div>

                  {claimActionMsg && (
                    <div className="mt-4 flex items-center gap-2 rounded-[10px] bg-primary-light p-3.5 text-ui-body font-medium text-primary border border-indigo-200">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                      <span>{claimActionMsg}</span>
                    </div>
                  )}

                  <div className="mt-4 space-y-4">
                    {loadingClaims ? (
                      <div className="space-y-3">
                        <Skeleton className="h-20 w-full rounded-[10px]" />
                        <Skeleton className="h-20 w-full rounded-[10px]" />
                      </div>
                    ) : claims.length > 0 ? (
                      claims.map((claim) => {
                        const isPending = claim.status === 'PENDING'
                        const isProcessing = claimActionId === claim.id
                        return (
                          <div
                            key={claim.id}
                            className="rounded-[12px] border border-line bg-page p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <UserIcon className="h-4 w-4 text-ink-small" />
                                <span className="text-item-name font-semibold text-ink-heading">
                                  {claim.claimant_name || `Claimant ${claim.claimant_id.slice(0, 8)}`}
                                </span>
                                <span className="text-ink-small">•</span>
                                <span className="text-caption font-normal text-ink-small">
                                  {new Date(claim.created_at).toLocaleDateString()}
                                </span>
                              </div>

                              <Badge
                                variant={
                                  claim.status === 'APPROVED'
                                    ? 'success'
                                    : claim.status === 'REJECTED'
                                    ? 'danger'
                                    : 'warning'
                                }
                                size="sm"
                              >
                                {claim.status}
                              </Badge>
                            </div>

                            <div className="rounded-[10px] bg-surface p-3.5 text-ui-body font-medium text-ink-body whitespace-pre-wrap leading-relaxed border border-line">
                              {claim.verification_details}
                            </div>

                            {isPending && (
                              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-line">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={isProcessing}
                                  onClick={() => handleRejectClaim(claim.id)}
                                  className="text-lost-text border-lost-border hover:bg-lost-bg"
                                  icon={<X className="h-4 w-4" />}
                                >
                                  Decline Claim
                                </Button>

                                <Button
                                  variant="found"
                                  size="sm"
                                  disabled={isProcessing}
                                  onClick={() => handleApproveClaim(claim.id)}
                                  icon={
                                    isProcessing ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Check className="h-4 w-4" />
                                    )
                                  }
                                >
                                  {isProcessing ? 'Processing...' : 'Approve Ownership'}
                                </Button>
                              </div>
                            )}
                          </div>
                        )
                      })
                    ) : (
                      <p className="text-ui-body font-medium text-ink-small py-2">
                        No ownership verification claims have been submitted for this item yet.
                      </p>
                    )}
                  </div>
                </Card>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </AppLayout>
  )
}
