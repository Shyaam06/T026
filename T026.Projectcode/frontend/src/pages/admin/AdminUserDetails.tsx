import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  AlertCircle,
  Ban,
  ShieldCheck,
  Mail,
  Phone,
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  ClipboardList,
  Package,
  ImageOff,
  ExternalLink,
} from 'lucide-react'
import { api } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { ReportTypeBadge, StatusBadge, MatchStatusBadge } from '@/components/StatusBadge'
import { ConfirmActionModal } from '@/components/admin/ConfirmActionModal'
import type { AdminUserDetail, ClaimStatus } from '@/types'

function formatDateTime(value: string | null) {
  if (!value) return 'Never'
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

function claimBadge(status: ClaimStatus) {
  if (status === 'APPROVED') return <Badge variant="success">Approved</Badge>
  if (status === 'REJECTED') return <Badge variant="danger">Rejected</Badge>
  return <Badge variant="warning">Pending</Badge>
}

export default function AdminUserDetails() {
  const { id } = useParams<{ id: string }>()
  const { user: currentUser } = useAuth()
  const [detail, setDetail] = useState<AdminUserDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [modalMode, setModalMode] = useState<'block' | 'unblock' | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const fetchDetails = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.get<AdminUserDetail>(`/admin/users/${id}`)
      setDetail(res.data)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load user details.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void fetchDetails()
  }, [fetchDetails])

  async function handleBlockToggle(reason: string) {
    if (!id || !modalMode) return
    setActionLoading(true)
    setActionError(null)
    try {
      const endpoint =
        modalMode === 'block' ? `/admin/users/${id}/block` : `/admin/users/${id}/unblock`
      const res = await api.patch(endpoint, { reason: reason || null })
      setDetail((prev) => (prev ? { ...prev, user: res.data } : prev))
      setModalMode(null)
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : `Failed to ${modalMode} this user account.`
      )
    } finally {
      setActionLoading(false)
    }
  }

  const isSelf = Boolean(currentUser?.id && detail?.user.id === currentUser.id)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/admin/users">
          <Button variant="outline" size="sm" icon={<ArrowLeft className="h-4 w-4" />}>
            Back to Users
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
                  Could not load user profile
                </p>
                <p className="text-caption font-normal text-ink-body mt-0.5">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => void fetchDetails()}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {loading && !detail ? (
        <div className="space-y-5">
          <Skeleton className="h-44 rounded-[16px]" />
          <Skeleton className="h-64 rounded-[16px]" />
        </div>
      ) : detail ? (
        <>
          {/* User Identity & Moderation Card */}
          <Card>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-page-title font-bold text-ink-heading">
                    {detail.user.full_name}
                  </h1>
                  {detail.user.is_blocked ? (
                    <Badge variant="danger" size="md" dot>
                      Blocked
                    </Badge>
                  ) : (
                    <Badge variant="success" size="md" dot>
                      Active
                    </Badge>
                  )}
                  {isSelf && <Badge variant="primary">Your Admin Account</Badge>}
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-caption font-normal text-ink-body">
                  <span className="flex items-center gap-1.5">
                    <Mail className="h-4 w-4 text-ink-small" />
                    {detail.user.email}
                  </span>
                  {detail.user.phone && (
                    <span className="flex items-center gap-1.5">
                      <Phone className="h-4 w-4 text-ink-small" />
                      {detail.user.phone}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-ink-small" />
                    Joined {formatDateTime(detail.user.created_at)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-ink-small" />
                    Last active {formatDateTime(detail.user.last_active_at)}
                  </span>
                </div>

                {detail.user.is_blocked && detail.user.blocked_reason && (
                  <div className="rounded-[10px] border border-lost-border bg-lost-bg px-4 py-2.5 text-caption font-normal text-lost-text">
                    <span className="font-semibold">Block reason:</span> {detail.user.blocked_reason}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0">
                {detail.user.is_blocked ? (
                  <Button
                    variant="found"
                    size="md"
                    disabled={isSelf}
                    onClick={() => {
                      setActionError(null)
                      setModalMode('unblock')
                    }}
                    icon={<ShieldCheck className="h-4 w-4" />}
                  >
                    Unblock User
                  </Button>
                ) : (
                  <Button
                    variant="danger"
                    size="md"
                    disabled={isSelf}
                    onClick={() => {
                      setActionError(null)
                      setModalMode('block')
                    }}
                    icon={<Ban className="h-4 w-4" />}
                  >
                    Block User
                  </Button>
                )}
                {isSelf && (
                  <p className="text-badge font-semibold text-ink-small">
                    Admins cannot block themselves.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-line pt-5">
              <div>
                <p className="text-caption font-normal text-ink-small">Reports</p>
                <p className="mt-1 text-section-title font-semibold text-ink-heading">
                  {detail.reports.length}
                </p>
              </div>
              <div>
                <p className="text-caption font-normal text-ink-small">Recovered Items</p>
                <p className="mt-1 text-section-title font-semibold text-ink-heading">
                  {detail.recovered_items.length}
                </p>
              </div>
              <div>
                <p className="text-caption font-normal text-ink-small">Matches</p>
                <p className="mt-1 text-section-title font-semibold text-ink-heading">
                  {detail.matches.length}
                </p>
              </div>
              <div>
                <p className="text-caption font-normal text-ink-small">Claims</p>
                <p className="mt-1 text-section-title font-semibold text-ink-heading">
                  {detail.claims.length}
                </p>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Reports */}
            <Card>
              <div className="flex items-center gap-2.5 pb-4 border-b border-line">
                <Package className="h-5 w-5 text-primary" />
                <h2 className="text-section-title font-semibold text-ink-heading">
                  Reports ({detail.reports.length})
                </h2>
              </div>

              {detail.reports.length === 0 ? (
                <p className="py-8 text-center text-caption font-normal text-ink-small">
                  No reports submitted by this user.
                </p>
              ) : (
                <div className="pt-4 space-y-3">
                  {detail.reports.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3.5 rounded-[12px] border border-line bg-page p-3"
                    >
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.item_name}
                          className="h-14 w-14 shrink-0 rounded-[10px] object-cover border border-line"
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[10px] border border-line bg-surface text-ink-small">
                          <ImageOff className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ReportTypeBadge reportType={item.report_type} />
                          <StatusBadge status={item.status} />
                          {item.is_hidden && <Badge variant="warning">Hidden</Badge>}
                        </div>
                        <p className="mt-1 text-item-name font-semibold text-ink-heading truncate">
                          {item.item_name}
                        </p>
                        <p className="text-caption font-normal text-ink-small truncate">
                          {item.location} &middot; {item.date_reported}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Recovered Items */}
            <Card>
              <div className="flex items-center gap-2.5 pb-4 border-b border-line">
                <CheckCircle2 className="h-5 w-5 text-recovered-text" />
                <h2 className="text-section-title font-semibold text-ink-heading">
                  Recovered Items ({detail.recovered_items.length})
                </h2>
              </div>

              {detail.recovered_items.length === 0 ? (
                <p className="py-8 text-center text-caption font-normal text-ink-small">
                  No recovered items recorded for this user yet.
                </p>
              ) : (
                <div className="pt-4 space-y-3">
                  {detail.recovered_items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3.5 rounded-[12px] border border-line bg-page p-3"
                    >
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.item_name}
                          className="h-14 w-14 shrink-0 rounded-[10px] object-cover border border-line"
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[10px] border border-line bg-surface text-ink-small">
                          <ImageOff className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ReportTypeBadge reportType={item.report_type} />
                          <StatusBadge status={item.status} />
                        </div>
                        <p className="mt-1 text-item-name font-semibold text-ink-heading truncate">
                          {item.item_name}
                        </p>
                        <p className="text-caption font-normal text-ink-small truncate">
                          {item.location} &middot; {item.date_reported}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Matches */}
            <Card>
              <div className="flex items-center gap-2.5 pb-4 border-b border-line">
                <Sparkles className="h-5 w-5 text-primary" />
                <h2 className="text-section-title font-semibold text-ink-heading">
                  Matches ({detail.matches.length})
                </h2>
              </div>

              {detail.matches.length === 0 ? (
                <p className="py-8 text-center text-caption font-normal text-ink-small">
                  No AI matches involving this user&apos;s items.
                </p>
              ) : (
                <div className="pt-4 space-y-3">
                  {detail.matches.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[12px] border border-line bg-page p-3.5"
                    >
                      <div className="min-w-0">
                        <p className="text-item-name font-semibold text-ink-heading truncate">
                          {m.lost_item_name} &harr; {m.found_item_name}
                        </p>
                        <p className="text-caption font-normal text-ink-small">
                          Score: {Math.round(m.final_score)}% &middot; {formatDateTime(m.created_at)}
                        </p>
                      </div>
                      <MatchStatusBadge status={m.match_status} />
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Claims Summary (No claim proof shown here) */}
            <Card>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-line">
                <div className="flex items-center gap-2.5">
                  <ClipboardList className="h-5 w-5 text-primary" />
                  <h2 className="text-section-title font-semibold text-ink-heading">
                    Claims ({detail.claims.length})
                  </h2>
                </div>
                <span className="text-badge font-semibold text-ink-small">
                  Proof shown on claim page only
                </span>
              </div>

              {detail.claims.length === 0 ? (
                <p className="py-8 text-center text-caption font-normal text-ink-small">
                  No claims involving this user.
                </p>
              ) : (
                <div className="pt-4 space-y-3">
                  {detail.claims.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[12px] border border-line bg-page p-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-item-name font-semibold text-ink-heading truncate">
                            {c.item_name}
                          </p>
                          {claimBadge(c.status)}
                        </div>
                        <p className="mt-0.5 text-caption font-normal text-ink-small">
                          Submitted {formatDateTime(c.created_at)}
                        </p>
                      </div>
                      <Link to={`/admin/claims/${c.id}`} className="shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<ExternalLink className="h-4 w-4" />}
                        >
                          Open Claim
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      ) : null}

      <ConfirmActionModal
        open={modalMode !== null}
        title={modalMode === 'block' ? 'Block this user?' : 'Unblock this user?'}
        description={
          modalMode === 'block'
            ? `Blocking ${detail?.user.full_name || 'this user'} prevents them from creating new reports or claims.`
            : `Restoring access allows ${detail?.user.full_name || 'this user'} to submit reports and claims again.`
        }
        confirmLabel={modalMode === 'block' ? 'Confirm Block' : 'Confirm Unblock'}
        variant={modalMode === 'block' ? 'danger' : 'found'}
        showReason
        reasonLabel="Moderation note"
        reasonPlaceholder={
          modalMode === 'block'
            ? 'Why is this account being blocked?'
            : 'Optional note for unblocking...'
        }
        loading={actionLoading}
        error={actionError}
        onCancel={() => {
          setModalMode(null)
          setActionError(null)
        }}
        onConfirm={handleBlockToggle}
      />
    </div>
  )
}
