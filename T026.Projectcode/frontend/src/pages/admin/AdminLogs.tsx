import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ScrollText,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
} from 'lucide-react'
import { api } from '@/services/api'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge, type BadgeVariant } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import type { AdminLogsPage } from '@/types'

const ACTION_OPTIONS = [
  'ALL',
  'BLOCK_USER',
  'UNBLOCK_USER',
  'HIDE_ITEM',
  'RESTORE_ITEM',
  'APPROVE_CLAIM',
  'REJECT_CLAIM',
  'VIEW_USER_DETAILS',
] as const

const ACTION_META: Record<string, { label: string; variant: BadgeVariant }> = {
  BLOCK_USER: { label: 'Block User', variant: 'danger' },
  UNBLOCK_USER: { label: 'Unblock User', variant: 'success' },
  HIDE_ITEM: { label: 'Hide Item', variant: 'warning' },
  RESTORE_ITEM: { label: 'Restore Item', variant: 'success' },
  APPROVE_CLAIM: { label: 'Approve Claim', variant: 'success' },
  REJECT_CLAIM: { label: 'Reject Claim', variant: 'danger' },
  VIEW_USER_DETAILS: { label: 'Viewed User Details', variant: 'default' },
}

function formatDateTime(value: string) {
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

function getTargetRoute(targetType: string, targetId: string): string | null {
  if (targetType === 'user') return `/admin/users/${targetId}`
  if (targetType === 'claim') return `/admin/claims/${targetId}`
  if (targetType === 'item') return '/admin/items'
  return null
}

export default function AdminLogs() {
  const [actionFilter, setActionFilter] = useState<string>('ALL')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<AdminLogsPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get<AdminLogsPage>('/admin/logs', {
        params: {
          action: actionFilter,
          page,
          page_size: 20,
        },
      })
      setData(res.data)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load activity log.')
    } finally {
      setLoading(false)
    }
  }, [actionFilter, page])

  useEffect(() => {
    void fetchLogs()
  }, [fetchLogs])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-badge font-semibold uppercase tracking-wider text-primary">
            Audit Trail
          </p>
          <h1 className="mt-1 text-page-title font-bold tracking-tight text-ink-heading">
            Activity Log
          </h1>
          <p className="mt-1 text-ui-body font-medium text-ink-small">
            Every moderation decision, user inspection, and visibility change recorded server-side.
          </p>
        </div>
        {data && (
          <Badge variant="outline" size="md" icon={<ScrollText className="h-4 w-4 text-primary" />}>
            {data.total} entries
          </Badge>
        )}
      </div>

      {/* Action Filter */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-ui-body font-medium text-ink-heading">Filter by action type</span>
          <select
            aria-label="Filter log action"
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value)
              setPage(1)
            }}
            className="min-h-[44px] w-full sm:w-72 rounded-[10px] border border-line bg-page px-3.5 text-ui-body font-medium text-ink-heading focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            {ACTION_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'ALL' ? 'All Actions' : ACTION_META[opt]?.label || opt}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {error && (
        <Card className="border-lost-border bg-lost-bg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-lost-text shrink-0 mt-0.5" />
              <div>
                <p className="text-item-name font-semibold text-lost-text">
                  Could not load activity log
                </p>
                <p className="text-caption font-normal text-ink-body mt-0.5">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => void fetchLogs()}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {loading && !data ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-16 rounded-[16px]" />
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        <Card className="py-12 text-center">
          <Inbox className="mx-auto h-10 w-10 text-ink-small" />
          <h2 className="mt-3 text-section-title font-semibold text-ink-heading">
            No audit log entries found
          </h2>
          <p className="mt-1 text-caption font-normal text-ink-small">
            Actions such as blocking users, hiding items, or reviewing claims appear here automatically.
          </p>
        </Card>
      ) : data ? (
        <Card className="p-0 overflow-hidden">
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-page">
                  <th className="px-6 py-3.5 text-badge font-semibold uppercase tracking-wider text-ink-small">
                    Admin
                  </th>
                  <th className="px-4 py-3.5 text-badge font-semibold uppercase tracking-wider text-ink-small">
                    Action
                  </th>
                  <th className="px-4 py-3.5 text-badge font-semibold uppercase tracking-wider text-ink-small">
                    Target
                  </th>
                  <th className="px-4 py-3.5 text-badge font-semibold uppercase tracking-wider text-ink-small">
                    Reason
                  </th>
                  <th className="px-6 py-3.5 text-right text-badge font-semibold uppercase tracking-wider text-ink-small">
                    Time
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.items.map((log) => {
                  const meta = ACTION_META[log.action] || {
                    label: log.action,
                    variant: 'default' as BadgeVariant,
                  }
                  const targetRoute = getTargetRoute(log.target_type, log.target_id)
                  return (
                    <tr key={log.id} className="hover:bg-page/60 transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-ui-body font-medium text-ink-heading">{log.admin_name}</p>
                        <p className="text-caption font-normal text-ink-small">{log.admin_email}</p>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </td>
                      <td className="px-4 py-4 text-caption font-normal">
                        {targetRoute ? (
                          <Link
                            to={targetRoute}
                            className="font-medium text-primary hover:underline"
                          >
                            {log.target_type}: {log.target_id.slice(0, 8)}&hellip;
                          </Link>
                        ) : (
                          <span className="text-ink-body">
                            {log.target_type}: {log.target_id}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-caption font-normal text-ink-body max-w-xs">
                        {log.reason || <span className="text-ink-small">—</span>}
                      </td>
                      <td className="px-6 py-4 text-right text-caption font-normal text-ink-small whitespace-nowrap">
                        {formatDateTime(log.created_at)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-line lg:hidden">
            {data.items.map((log) => {
              const meta = ACTION_META[log.action] || {
                label: log.action,
                variant: 'default' as BadgeVariant,
              }
              const targetRoute = getTargetRoute(log.target_type, log.target_id)
              return (
                <div key={log.id} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                    <span className="text-badge font-semibold text-ink-small">
                      {formatDateTime(log.created_at)}
                    </span>
                  </div>
                  <p className="text-ui-body font-medium text-ink-heading">
                    {log.admin_name}{' '}
                    <span className="text-caption font-normal text-ink-small">
                      ({log.admin_email})
                    </span>
                  </p>
                  <p className="text-caption font-normal text-ink-body">
                    Target:{' '}
                    {targetRoute ? (
                      <Link to={targetRoute} className="font-medium text-primary hover:underline">
                        {log.target_type} ({log.target_id.slice(0, 8)}&hellip;)
                      </Link>
                    ) : (
                      `${log.target_type} (${log.target_id})`
                    )}
                  </p>
                  {log.reason && (
                    <p className="rounded-[10px] border border-line bg-page px-3 py-2 text-caption font-normal text-ink-body">
                      {log.reason}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-line bg-page px-6 py-4">
            <p className="text-caption font-normal text-ink-small">
              Page <span className="font-semibold text-ink-heading">{data.page}</span> of{' '}
              <span className="font-semibold text-ink-heading">{data.total_pages}</span> ({data.total}{' '}
              entries)
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                icon={<ChevronLeft className="h-4 w-4" />}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.total_pages || loading}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      ) : null}
    </div>
  )
}
