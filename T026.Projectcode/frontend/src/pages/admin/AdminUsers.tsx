import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  Search,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Inbox,
} from 'lucide-react'
import { api } from '@/services/api'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import type { AdminUsersPage } from '@/types'

function formatDate(value: string | null) {
  if (!value) return 'Never'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function AdminUsers() {
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'BLOCKED'>('ALL')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<AdminUsersPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const pageSize = 10

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim())
      setPage(1)
    }, 250)
    return () => clearTimeout(timer)
  }, [searchInput])

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get<AdminUsersPage>('/admin/users', {
        params: {
          search: searchQuery,
          status: statusFilter,
          page,
          page_size: pageSize,
        },
      })
      setData(res.data)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load user directory.')
    } finally {
      setLoading(false)
    }
  }, [searchQuery, statusFilter, page])

  useEffect(() => {
    void fetchUsers()
  }, [fetchUsers])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-badge font-semibold uppercase tracking-wider text-primary">
            User Management
          </p>
          <h1 className="mt-1 text-page-title font-bold tracking-tight text-ink-heading">
            Users
          </h1>
          <p className="mt-1 text-ui-body font-medium text-ink-small">
            Search registered members, track activity, and inspect moderation details.
          </p>
        </div>
        {data && (
          <Badge variant="outline" size="md" icon={<Users className="h-4 w-4 text-primary" />}>
            {data.total} total users
          </Badge>
        )}
      </div>

      {/* Filters */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-small" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by full name or email..."
              aria-label="Search users"
              className="min-h-[44px] w-full rounded-[10px] border border-line bg-page pl-10 pr-4 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'ACTIVE', 'BLOCKED'] as const).map((status) => {
              const active = statusFilter === status
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    setStatusFilter(status)
                    setPage(1)
                  }}
                  className={`min-h-[44px] rounded-[10px] border px-4 text-ui-body font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    active
                      ? 'border-primary bg-primary text-white'
                      : 'border-line bg-surface text-ink-body hover:bg-page'
                  }`}
                >
                  {status === 'ALL' ? 'All Users' : status === 'ACTIVE' ? 'Active' : 'Blocked'}
                </button>
              )
            })}
          </div>
        </div>
      </Card>

      {error && (
        <Card className="border-lost-border bg-lost-bg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-lost-text shrink-0 mt-0.5" />
              <div>
                <p className="text-item-name font-semibold text-lost-text">
                  Could not load users
                </p>
                <p className="text-caption font-normal text-ink-body mt-0.5">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => void fetchUsers()}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {/* Results */}
      {loading && !data ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-[16px]" />
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        <Card className="py-12 text-center">
          <Inbox className="mx-auto h-10 w-10 text-ink-small" />
          <h2 className="mt-3 text-section-title font-semibold text-ink-heading">
            No matching users found
          </h2>
          <p className="mt-1 text-caption font-normal text-ink-small">
            Try clearing your search term or switching the status filter.
          </p>
        </Card>
      ) : data ? (
        <Card className="p-0 overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-page">
                  <th className="px-6 py-3.5 text-badge font-semibold uppercase tracking-wider text-ink-small">
                    User
                  </th>
                  <th className="px-4 py-3.5 text-badge font-semibold uppercase tracking-wider text-ink-small">
                    Joined
                  </th>
                  <th className="px-4 py-3.5 text-badge font-semibold uppercase tracking-wider text-ink-small">
                    Last Active
                  </th>
                  <th className="px-4 py-3.5 text-badge font-semibold uppercase tracking-wider text-ink-small">
                    Reports / Claims
                  </th>
                  <th className="px-4 py-3.5 text-badge font-semibold uppercase tracking-wider text-ink-small">
                    Status
                  </th>
                  <th className="px-6 py-3.5 text-right text-badge font-semibold uppercase tracking-wider text-ink-small">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.items.map((u) => (
                  <tr key={u.id} className="hover:bg-page/60 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-item-name font-semibold text-ink-heading">{u.full_name}</p>
                      <p className="text-caption font-normal text-ink-small">{u.email}</p>
                    </td>
                    <td className="px-4 py-4 text-caption font-normal text-ink-body whitespace-nowrap">
                      {formatDate(u.created_at)}
                    </td>
                    <td className="px-4 py-4 text-caption font-normal text-ink-body whitespace-nowrap">
                      {formatDate(u.last_active_at)}
                    </td>
                    <td className="px-4 py-4 text-ui-body font-medium text-ink-heading whitespace-nowrap">
                      {u.reports_count} reports &middot; {u.claims_count} claims
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      {u.is_blocked ? (
                        <Badge variant="danger" dot>
                          Blocked
                        </Badge>
                      ) : (
                        <Badge variant="success" dot>
                          Active
                        </Badge>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <Link to={`/admin/users/${u.id}`}>
                        <Button variant="outline" size="sm" icon={<Eye className="h-4 w-4" />}>
                          Details
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-line lg:hidden">
            {data.items.map((u) => (
              <div key={u.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-item-name font-semibold text-ink-heading truncate">
                      {u.full_name}
                    </p>
                    <p className="text-caption font-normal text-ink-small truncate">{u.email}</p>
                  </div>
                  {u.is_blocked ? (
                    <Badge variant="danger" dot>
                      Blocked
                    </Badge>
                  ) : (
                    <Badge variant="success" dot>
                      Active
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-caption font-normal text-ink-body">
                  <div>
                    <span className="text-ink-small">Joined:</span> {formatDate(u.created_at)}
                  </div>
                  <div>
                    <span className="text-ink-small">Active:</span> {formatDate(u.last_active_at)}
                  </div>
                  <div>
                    <span className="text-ink-small">Reports:</span> {u.reports_count}
                  </div>
                  <div>
                    <span className="text-ink-small">Claims:</span> {u.claims_count}
                  </div>
                </div>

                <Link to={`/admin/users/${u.id}`} className="block pt-1">
                  <Button variant="outline" size="sm" className="w-full" icon={<Eye className="h-4 w-4" />}>
                    View User Details
                  </Button>
                </Link>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-line bg-page px-6 py-4">
            <p className="text-caption font-normal text-ink-small">
              Page <span className="font-semibold text-ink-heading">{data.page}</span> of{' '}
              <span className="font-semibold text-ink-heading">{data.total_pages}</span> ({data.total}{' '}
              users)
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
