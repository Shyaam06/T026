import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  XCircle,
  ImageOff,
  MapPin,
  Calendar,
  Tag,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react'
import { api } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { ReportTypeBadge, StatusBadge } from '@/components/StatusBadge'
import { ConfirmActionModal } from '@/components/admin/ConfirmActionModal'
import type { AdminClaimDetail, ClaimStatus } from '@/types'

function formatDateTime(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function claimStatusBadge(status: ClaimStatus) {
  if (status === 'APPROVED') {
    return (
      <Badge variant="success" size="md" dot>
        Approved
      </Badge>
    )
  }
  if (status === 'REJECTED') {
    return (
      <Badge variant="danger" size="md" dot>
        Rejected
      </Badge>
    )
  }
  return (
    <Badge variant="warning" size="md" dot>
      Pending Review
    </Badge>
  )
}

export default function AdminClaimReview() {
  const { id } = useParams<{ id: string }>()
  const { user: currentUser } = useAuth()

  const [detail, setDetail] = useState<AdminClaimDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [decisionMode, setDecisionMode] = useState<'approve' | 'reject' | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [successNotice, setSuccessNotice] = useState<string | null>(null)

  const fetchClaim = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.get<AdminClaimDetail>(`/admin/claims/${id}`)
      setDetail(res.data)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load claim details.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void fetchClaim()
  }, [fetchClaim])

  async function handleDecisionConfirm(reason: string) {
    if (!id || !decisionMode) return
    setActionLoading(true)
    setActionError(null)
    try {
      const endpoint =
        decisionMode === 'approve'
          ? `/admin/claims/${id}/approve`
          : `/admin/claims/${id}/reject`
      const res = await api.patch<AdminClaimDetail>(endpoint, { reason })
      setDetail(res.data)
      setSuccessNotice(
        decisionMode === 'approve'
          ? 'Claim approved. Item status is now RECOVERED and notifications have been sent.'
          : 'Claim rejected. Item status remains unchanged and claimant has been notified.'
      )
      setDecisionMode(null)
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : `Failed to ${decisionMode} claim.`
      )
    } finally {
      setActionLoading(false)
    }
  }

  const isPartyToClaim = Boolean(
    currentUser?.id &&
      detail &&
      (currentUser.id === detail.claimant_id || currentUser.id === detail.reporter_id)
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/admin/claims">
          <Button variant="outline" size="sm" icon={<ArrowLeft className="h-4 w-4" />}>
            Back to Claims
          </Button>
        </Link>
      </div>

      {error && (
        <Card className="border-lost-border bg-lost-bg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-lost-text shrink-0 mt-0.5" />
              <div>
                <p className="text-item-name font-semibold text-lost-text">
                  Could not load claim
                </p>
                <p className="text-caption font-normal text-ink-body mt-0.5">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => void fetchClaim()}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {successNotice && (
        <Card className="border-found-border bg-found-bg">
          <div className="flex items-start gap-3 text-found-text">
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
            <p className="text-ui-body font-medium">{successNotice}</p>
          </div>
        </Card>
      )}

      {loading && !detail ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-96 rounded-[16px]" />
          <Skeleton className="h-96 rounded-[16px]" />
        </div>
      ) : detail ? (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-badge font-semibold uppercase tracking-wider text-primary">
                Claim Verification Review
              </p>
              <h1 className="mt-1 text-page-title font-bold tracking-tight text-ink-heading">
                {detail.item_name}
              </h1>
              <p className="mt-1 text-caption font-normal text-ink-small">
                Submitted {formatDateTime(detail.created_at)}
                {detail.reviewed_at ? ` • Reviewed ${formatDateTime(detail.reviewed_at)}` : ''}
              </p>
            </div>
            {claimStatusBadge(detail.status)}
          </div>

          {/* Side-by-Side Comparison: Item vs Claimant Proof */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Reported Item Card */}
            <Card>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-line">
                <h2 className="text-section-title font-semibold text-ink-heading">
                  Reported Item
                </h2>
                <div className="flex items-center gap-2">
                  <ReportTypeBadge reportType={detail.item_report_type} />
                  <StatusBadge status={detail.item_status} />
                </div>
              </div>

              <div className="pt-5 space-y-4">
                {detail.item_image_url ? (
                  <img
                    src={detail.item_image_url}
                    alt={detail.item_name}
                    className="w-full max-h-72 rounded-[12px] object-cover border border-line"
                  />
                ) : (
                  <div className="flex h-48 w-full items-center justify-center rounded-[12px] border border-line bg-page text-ink-small gap-2">
                    <ImageOff className="h-5 w-5" />
                    <span className="text-caption font-normal">No photo provided</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-[12px] border border-line bg-page p-4 text-caption font-normal">
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-primary shrink-0" />
                    <span>
                      Category:{' '}
                      <strong className="text-ink-heading">{detail.item_category}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary shrink-0" />
                    <span>
                      Date:{' '}
                      <strong className="text-ink-heading">{detail.item_date_reported}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 sm:col-span-2">
                    <MapPin className="h-4 w-4 text-primary shrink-0" />
                    <span>
                      Location:{' '}
                      <strong className="text-ink-heading">{detail.item_location}</strong>
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-caption font-semibold text-ink-small uppercase tracking-wider mb-1.5">
                    Item Description
                  </h3>
                  <p className="text-ui-body font-normal text-ink-body leading-relaxed whitespace-pre-wrap">
                    {detail.item_description}
                  </p>
                </div>

                <div className="rounded-[12px] border border-line bg-page p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-badge font-semibold uppercase tracking-wider text-ink-small">
                      Item Reporter
                    </p>
                    <p className="text-ui-body font-medium text-ink-heading truncate">
                      {detail.reporter_name}
                    </p>
                    <p className="text-caption font-normal text-ink-small truncate">
                      {detail.reporter_email}
                    </p>
                  </div>
                  <Link to={`/admin/users/${detail.reporter_id}`}>
                    <Button variant="outline" size="sm" icon={<UserIcon className="h-4 w-4" />}>
                      Profile
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>

            {/* Claimant Proof Card */}
            <Card>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-line">
                <h2 className="text-section-title font-semibold text-ink-heading">
                  Claimant&apos;s Proof
                </h2>
                <Badge variant="primary" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                  Verification Details
                </Badge>
              </div>

              <div className="pt-5 space-y-5">
                <div className="rounded-[12px] border border-line bg-page p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-badge font-semibold uppercase tracking-wider text-ink-small">
                      Claimant
                    </p>
                    <p className="text-ui-body font-medium text-ink-heading truncate">
                      {detail.claimant_name}
                    </p>
                    <p className="text-caption font-normal text-ink-small truncate">
                      {detail.claimant_email}
                    </p>
                  </div>
                  <Link to={`/admin/users/${detail.claimant_id}`}>
                    <Button variant="outline" size="sm" icon={<UserIcon className="h-4 w-4" />}>
                      Profile
                    </Button>
                  </Link>
                </div>

                <div>
                  <h3 className="text-caption font-semibold text-ink-small uppercase tracking-wider mb-2">
                    Submitted Proof of Ownership
                  </h3>
                  <div className="rounded-[12px] border border-indigo-200 bg-primary-light/40 p-4 text-ui-body font-normal text-ink-heading leading-relaxed whitespace-pre-wrap">
                    {detail.verification_details}
                  </div>
                </div>

                {/* Decision Controls */}
                <div className="border-t border-line pt-5">
                  {detail.status !== 'PENDING' ? (
                    <div className="rounded-[12px] border border-line bg-page p-4 text-caption font-normal text-ink-body">
                      This claim was already{' '}
                      <strong className="text-ink-heading">{detail.status.toLowerCase()}</strong> on{' '}
                      {formatDateTime(detail.reviewed_at)}.
                    </div>
                  ) : isPartyToClaim ? (
                    <div className="rounded-[12px] border border-amber-200 bg-amber-50 p-4 text-caption font-normal text-amber-800">
                      You are involved in this claim as the claimant or reporter, so another
                      administrator or reporter must decide it.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-caption font-normal text-ink-small">
                        Compare the item details with the claimant&apos;s proof. A written reason is
                        required for both approvals and rejections.
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        <Button
                          variant="found"
                          size="md"
                          onClick={() => {
                            setActionError(null)
                            setDecisionMode('approve')
                          }}
                          icon={<CheckCircle2 className="h-4 w-4" />}
                        >
                          Approve Claim
                        </Button>
                        <Button
                          variant="danger"
                          size="md"
                          onClick={() => {
                            setActionError(null)
                            setDecisionMode('reject')
                          }}
                          icon={<XCircle className="h-4 w-4" />}
                        >
                          Reject Claim
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>
        </>
      ) : null}

      <ConfirmActionModal
        open={decisionMode !== null}
        title={decisionMode === 'approve' ? 'Approve this claim?' : 'Reject this claim?'}
        description={
          decisionMode === 'approve'
            ? `Approving marks "${detail?.item_name}" as RECOVERED and notifies the claimant and reporter.`
            : `Rejecting declines this claim for "${detail?.item_name}" without changing item status.`
        }
        confirmLabel={decisionMode === 'approve' ? 'Confirm Approve' : 'Confirm Reject'}
        variant={decisionMode === 'approve' ? 'found' : 'danger'}
        showReason
        requireReason
        reasonLabel="Decision reason"
        reasonPlaceholder={
          decisionMode === 'approve'
            ? 'Explain why proof matches ownership...'
            : 'Explain why proof was insufficient...'
        }
        loading={actionLoading}
        error={actionError}
        onCancel={() => {
          setDecisionMode(null)
          setActionError(null)
        }}
        onConfirm={handleDecisionConfirm}
      />
    </div>
  )
}
