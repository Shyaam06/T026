import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell,
  Sparkles,
  CheckCircle2,
  Clock,
  Check,
  ArrowRight,
  AlertCircle,
  X,
  Loader2,
  ShieldCheck,
} from 'lucide-react'
import { AppLayout } from '@/layouts/AppLayout'
import { api } from '@/services/api'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { MatchStatusBadge } from '@/components/StatusBadge'
import { formatMatchAlertTitle } from '@/utils/matchDisplay'
import type { AppNotification } from '@/types'

export default function Notifications() {
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successBanner, setSuccessBanner] = useState<string | null>(null)
  const [filter, setFilter] = useState<'ALL' | 'UNREAD' | 'MATCHES'>('ALL')
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null)

  useEffect(() => {
    fetchNotifications()
  }, [])

  function fetchNotifications() {
    setLoading(true)
    setError(null)
    api
      .get<AppNotification[]>('/notifications')
      .then((res) => {
        setNotifications(res.data || [])
      })
      .catch((err) => {
        setError(err.response?.data?.detail || err.message)
      })
      .finally(() => {
        setLoading(false)
      })
  }

  async function markAllRead() {
    try {
      await api.patch('/notifications/read-all')
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    } catch (err: any) {
      console.error('Failed to mark all read:', err)
    }
  }

  async function markSingleRead(id: string) {
    try {
      await api.patch(`/notifications/${id}/read`)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      )
    } catch (err: any) {
      console.error('Failed to mark notification read:', err)
    }
  }

  async function handleConfirmMatch(notification: AppNotification) {
    if (!notification.match_id) return
    setActionInProgressId(notification.id)
    setError(null)
    try {
      await api.patch(`/matching/${notification.match_id}/confirm`)
      if (!notification.is_read) {
        await api.patch(`/notifications/${notification.id}/read`).catch(() => {})
      }
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notification.id
            ? { ...n, match_status: 'CONFIRMED', is_read: true }
            : n
        )
      )
      setSuccessBanner('Match confirmed directly from notifications!')
      setTimeout(() => setSuccessBanner(null), 4000)
    } catch (err: any) {
      setError(err?.message || 'Failed to confirm match.')
    } finally {
      setActionInProgressId(null)
    }
  }

  async function handleRejectMatch(notification: AppNotification) {
    if (!notification.match_id) return
    setActionInProgressId(notification.id)
    setError(null)
    try {
      await api.patch(`/matching/${notification.match_id}/reject`)
      if (!notification.is_read) {
        await api.patch(`/notifications/${notification.id}/read`).catch(() => {})
      }
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notification.id
            ? { ...n, match_status: 'REJECTED', is_read: true }
            : n
        )
      )
      setSuccessBanner('Match rejected.')
      setTimeout(() => setSuccessBanner(null), 3000)
    } catch (err: any) {
      setError(err?.message || 'Failed to reject match.')
    } finally {
      setActionInProgressId(null)
    }
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length

  const filtered = notifications.filter((n) => {
    if (filter === 'UNREAD') return !n.is_read
    if (filter === 'MATCHES') return !!n.match_id
    return true
  })

  return (
    <AppLayout>
      <div className="w-full space-y-6 pb-12">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-line pb-6">
          <div>
            <span className="text-badge font-semibold uppercase tracking-wider text-primary">
              Activity Hub
            </span>
            <h1 className="mt-1 text-page-title font-bold tracking-tight text-ink-heading leading-tight">
              Notification Center
            </h1>
            <p className="mt-1 text-ui-body font-medium text-ink-small">
              Stay informed with real-time AI match alerts and quick verification actions.
            </p>
          </div>

          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={markAllRead}
              className="shrink-0"
              icon={<Check className="h-4 w-4" />}
            >
              Mark All as Read
            </Button>
          )}
        </div>

        {/* Success Banner */}
        {successBanner && (
          <div className="flex items-start gap-3 rounded-[16px] border border-found-border bg-found-bg p-4 text-ui-body text-found-text">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-found-text mt-0.5" />
            <div>
              <p className="font-semibold">Success</p>
              <p className="text-caption font-normal text-found-text mt-0.5">{successBanner}</p>
            </div>
          </div>
        )}

        {/* Global Error Banner */}
        {error && (
          <div className="flex items-start gap-3 rounded-[16px] border border-lost-border bg-lost-bg p-4 text-ui-body text-lost-text">
            <AlertCircle className="h-5 w-5 shrink-0 text-lost-text mt-0.5" />
            <div>
              <p className="font-semibold">Notification request failed</p>
              <p className="text-caption font-normal text-lost-text mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap p-1 rounded-[12px] border border-line bg-surface gap-1">
            <button
              type="button"
              onClick={() => setFilter('ALL')}
              className={`min-h-[44px] rounded-[10px] px-3.5 py-2 text-ui-body font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                filter === 'ALL'
                  ? 'bg-primary-light text-primary border border-indigo-200'
                  : 'text-ink-body hover:text-ink-heading hover:bg-page border border-transparent'
              }`}
            >
              All Alerts
            </button>
            <button
              type="button"
              onClick={() => setFilter('UNREAD')}
              className={`flex min-h-[44px] items-center gap-2 rounded-[10px] px-3.5 py-2 text-ui-body font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                filter === 'UNREAD'
                  ? 'bg-primary-light text-primary border border-indigo-200'
                  : 'text-ink-body hover:text-ink-heading hover:bg-page border border-transparent'
              }`}
            >
              <span>Unread</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-primary px-2 py-0.5 text-badge font-semibold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setFilter('MATCHES')}
              className={`min-h-[44px] rounded-[10px] px-3.5 py-2 text-ui-body font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                filter === 'MATCHES'
                  ? 'bg-primary-light text-primary border border-indigo-200'
                  : 'text-ink-body hover:text-ink-heading hover:bg-page border border-transparent'
              }`}
            >
              Matches
            </button>
          </div>

          <span className="text-caption font-normal text-ink-small">
            {filtered.length} notification{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Notification List */}
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full rounded-[16px]" />
            <Skeleton className="h-28 w-full rounded-[16px]" />
            <Skeleton className="h-28 w-full rounded-[16px]" />
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {filtered.map((item) => {
              const isMatch = !!item.match_id
              const isProcessing = actionInProgressId === item.id
              const isConfirmed = item.match_status === 'CONFIRMED'
              const isPotential = !item.match_status || item.match_status === 'POTENTIAL'
              const displayTitle = isMatch
                ? formatMatchAlertTitle(item.title, item.message)
                : item.title

              return (
                <Card
                  key={item.id}
                  hover
                  className={
                    !item.is_read
                      ? 'bg-primary-light/35 border-indigo-200'
                      : ''
                  }
                >
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    {/* 56px Thumbnail or Icon */}
                    <div className="shrink-0">
                      {item.image_url ? (
                        <div className="h-14 w-14 rounded-[10px] overflow-hidden border border-line bg-page">
                          <img
                            src={item.image_url}
                            alt="Match candidate"
                            className="h-14 w-14 object-cover"
                          />
                        </div>
                      ) : (
                        <div
                          className={`flex h-14 w-14 items-center justify-center rounded-[10px] border ${
                            isMatch
                              ? 'bg-primary-light text-primary border-indigo-200'
                              : 'bg-found-bg text-found-text border-found-border'
                          }`}
                        >
                          {isMatch ? (
                            <Sparkles className="h-6 w-6" />
                          ) : (
                            <CheckCircle2 className="h-6 w-6" />
                          )}
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <h3 className="text-item-name font-semibold text-ink-heading line-clamp-2 leading-snug">
                            {displayTitle}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2">
                            {isMatch && <MatchStatusBadge status={item.match_status} />}
                            {!item.is_read && (
                              <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                            )}
                          </div>
                        </div>

                        <span className="text-caption font-normal text-ink-small shrink-0 flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          {new Date(item.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      <p className="text-ui-body font-medium text-ink-body leading-relaxed">
                        {item.message}
                      </p>

                      {/* Quick Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
                        <div className="flex flex-wrap items-center gap-3">
                          {item.target_item_id ? (
                            <Link
                              to={`/matches/${item.target_item_id}`}
                              className="inline-flex min-h-[44px] items-center gap-1.5 text-ui-body font-medium text-primary hover:text-primary-hover transition-colors rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                              onClick={() => {
                                if (!item.is_read) markSingleRead(item.id)
                              }}
                            >
                              <span>Inspect Matches</span>
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          ) : (
                            <Link
                              to="/my-items"
                              className="inline-flex min-h-[44px] items-center gap-1.5 text-ui-body font-medium text-primary hover:text-primary-hover transition-colors rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                              onClick={() => {
                                if (!item.is_read) markSingleRead(item.id)
                              }}
                            >
                              <span>View Reports</span>
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          )}

                          {!item.is_read && (
                            <button
                              type="button"
                              onClick={() => markSingleRead(item.id)}
                              className="min-h-[44px] px-2 text-ui-body font-medium text-ink-small hover:text-ink-heading transition-colors cursor-pointer rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                              Mark read
                            </button>
                          )}
                        </div>

                        {/* Inline Confirm / Reject Buttons */}
                        {isMatch && isPotential && (
                          <div className="flex flex-wrap items-center gap-2.5">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isProcessing}
                              onClick={() => handleRejectMatch(item)}
                              className="text-lost-text border-lost-border hover:bg-lost-bg"
                              icon={<X className="h-4 w-4" />}
                            >
                              Not mine
                            </Button>

                            <Button
                              variant="found"
                              size="sm"
                              disabled={isProcessing}
                              onClick={() => handleConfirmMatch(item)}
                              icon={
                                isProcessing ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Check className="h-4 w-4" />
                                )
                              }
                            >
                              {isProcessing ? 'Saving...' : 'This is mine'}
                            </Button>
                          </div>
                        )}

                        {/* Direct Claim Action for Confirmed Matches */}
                        {isMatch && isConfirmed && item.target_item_id && (
                          <Link to={`/matches/${item.target_item_id}`}>
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={<ShieldCheck className="h-4 w-4 text-primary" />}
                            >
                              Claim / Verify Item
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        ) : (
          <EmptyState
            icon={<Bell className="h-7 w-7 text-primary" />}
            title="All Caught Up"
            description="You have no notifications pending. Real-time updates and match alerts will appear here as items are reported."
          />
        )}
      </div>
    </AppLayout>
  )
}
