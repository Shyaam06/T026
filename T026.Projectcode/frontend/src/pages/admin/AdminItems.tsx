import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Search,
  AlertCircle,
  Eye,
  EyeOff,
  RotateCcw,
  ImageOff,
  Inbox,
  MapPin,
  Calendar,
  User as UserIcon,
  X,
  ChevronLeft,
  ChevronRight,
  Package,
} from 'lucide-react'
import { api } from '@/services/api'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { ReportTypeBadge, StatusBadge } from '@/components/StatusBadge'
import { ConfirmActionModal } from '@/components/admin/ConfirmActionModal'
import type { AdminItemRow, AdminItemsPage, ItemCategory } from '@/types'

const CATEGORIES: Array<'ALL' | ItemCategory> = [
  'ALL',
  'Electronics',
  'Personal Items',
  'Documents',
  'Accessories',
  'Clothing',
  'Books',
  'Keys',
  'Bags',
  'Other',
]

export default function AdminItems() {
  const [searchParams] = useSearchParams()
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [reportType, setReportType] = useState<string>(
    () => searchParams.get('report_type') || 'ALL'
  )
  const [statusFilter, setStatusFilter] = useState<string>(
    () => searchParams.get('status') || 'ALL'
  )
  const [visibility, setVisibility] = useState<string>('ALL')
  const [category, setCategory] = useState<string>('ALL')
  const [page, setPage] = useState(1)

  const [data, setData] = useState<AdminItemsPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [viewingItem, setViewingItem] = useState<AdminItemRow | null>(null)
  const [modalTarget, setModalTarget] = useState<{
    item: AdminItemRow
    mode: 'hide' | 'restore'
  } | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim())
      setPage(1)
    }, 250)
    return () => clearTimeout(timer)
  }, [searchInput])

  const fetchItems = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get<AdminItemsPage>('/admin/items', {
        params: {
          search: searchQuery,
          report_type: reportType,
          status: statusFilter,
          visibility,
          category,
          page,
          page_size: 12,
        },
      })
      setData(res.data)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load items.')
    } finally {
      setLoading(false)
    }
  }, [searchQuery, reportType, statusFilter, visibility, category, page])

  useEffect(() => {
    void fetchItems()
  }, [fetchItems])

  async function handleVisibilityConfirm(reason: string) {
    if (!modalTarget) return
    setActionLoading(true)
    setActionError(null)
    try {
      const endpoint =
        modalTarget.mode === 'hide'
          ? `/admin/items/${modalTarget.item.id}/hide`
          : `/admin/items/${modalTarget.item.id}/restore`
      const res = await api.patch<AdminItemRow>(endpoint, { reason: reason || null })
      const updated = res.data
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((row) => (row.id === updated.id ? updated : row)),
            }
          : prev
      )
      if (viewingItem?.id === updated.id) {
        setViewingItem(updated)
      }
      setModalTarget(null)
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : `Failed to ${modalTarget.mode} item.`
      )
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-badge font-semibold uppercase tracking-wider text-primary">
            Content Moderation
          </p>
          <h1 className="mt-1 text-page-title font-bold tracking-tight text-ink-heading">
            Items
          </h1>
          <p className="mt-1 text-ui-body font-medium text-ink-small">
            Inspect reported items and hide or restore suspicious entries without deleting records.
          </p>
        </div>
        {data && (
          <Badge variant="outline" size="md" icon={<Package className="h-4 w-4 text-primary" />}>
            {data.total} items
          </Badge>
        )}
      </div>

      {/* Filters Card */}
      <Card>
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-small" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search item name, location, description, or reporter..."
              aria-label="Search items"
              className="min-h-[44px] w-full rounded-[10px] border border-line bg-page pl-10 pr-4 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="block">
              <span className="block text-badge font-semibold text-ink-small mb-1">Type</span>
              <select
                value={reportType}
                onChange={(e) => {
                  setReportType(e.target.value)
                  setPage(1)
                }}
                className="min-h-[44px] w-full rounded-[10px] border border-line bg-page px-3 text-ui-body font-medium text-ink-heading focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="ALL">All Types</option>
                <option value="LOST">Lost</option>
                <option value="FOUND">Found</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-badge font-semibold text-ink-small mb-1">Visibility</span>
              <select
                value={visibility}
                onChange={(e) => {
                  setVisibility(e.target.value)
                  setPage(1)
                }}
                className="min-h-[44px] w-full rounded-[10px] border border-line bg-page px-3 text-ui-body font-medium text-ink-heading focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="ALL">All Visibility</option>
                <option value="VISIBLE">Visible Only</option>
                <option value="HIDDEN">Hidden Only</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-badge font-semibold text-ink-small mb-1">Status</span>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setPage(1)
                }}
                className="min-h-[44px] w-full rounded-[10px] border border-line bg-page px-3 text-ui-body font-medium text-ink-heading focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="MATCHED">Match Found</option>
                <option value="CLAIMED">Claimed</option>
                <option value="RECOVERED">Recovered</option>
                <option value="CLOSED">Closed</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-badge font-semibold text-ink-small mb-1">Category</span>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value)
                  setPage(1)
                }}
                className="min-h-[44px] w-full rounded-[10px] border border-line bg-page px-3 text-ui-body font-medium text-ink-heading focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'ALL' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </label>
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
                  Could not load items
                </p>
                <p className="text-caption font-normal text-ink-body mt-0.5">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => void fetchItems()}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {loading && !data ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-24 rounded-[16px]" />
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        <Card className="py-12 text-center">
          <Inbox className="mx-auto h-10 w-10 text-ink-small" />
          <h2 className="mt-3 text-section-title font-semibold text-ink-heading">
            No items match these filters
          </h2>
          <p className="mt-1 text-caption font-normal text-ink-small">
            Adjust search criteria or filters to view reported items.
          </p>
        </Card>
      ) : data ? (
        <Card className="p-0 overflow-hidden">
          <div className="divide-y divide-line">
            {data.items.map((item) => (
              <div
                key={item.id}
                className={`p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                  item.is_hidden ? 'bg-amber-50/40' : 'hover:bg-page/60'
                }`}
              >
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.item_name}
                      className="h-14 w-14 shrink-0 rounded-[10px] object-cover border border-line"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[10px] border border-line bg-page text-ink-small">
                      <ImageOff className="h-5 w-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <ReportTypeBadge reportType={item.report_type} />
                      <StatusBadge status={item.status} />
                      <Badge variant="outline">{item.category}</Badge>
                      {item.is_hidden ? (
                        <Badge variant="warning" dot>
                          Hidden
                        </Badge>
                      ) : (
                        <Badge variant="success" dot>
                          Visible
                        </Badge>
                      )}
                    </div>

                    <p className="text-item-name font-semibold text-ink-heading truncate">
                      {item.item_name}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption font-normal text-ink-small">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {item.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {item.date_reported}
                      </span>
                      <Link
                        to={`/admin/users/${item.user_id}`}
                        className="flex items-center gap-1 text-primary hover:underline font-medium"
                      >
                        <UserIcon className="h-3.5 w-3.5" />
                        {item.reporter_name}
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setViewingItem(item)}
                    icon={<Eye className="h-4 w-4" />}
                  >
                    View
                  </Button>
                  {item.is_hidden ? (
                    <Button
                      variant="found"
                      size="sm"
                      onClick={() => {
                        setActionError(null)
                        setModalTarget({ item, mode: 'restore' })
                      }}
                      icon={<RotateCcw className="h-4 w-4" />}
                    >
                      Restore
                    </Button>
                  ) : (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        setActionError(null)
                        setModalTarget({ item, mode: 'hide' })
                      }}
                      icon={<EyeOff className="h-4 w-4" />}
                    >
                      Hide
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-line bg-page px-6 py-4">
            <p className="text-caption font-normal text-ink-small">
              Page <span className="font-semibold text-ink-heading">{data.page}</span> of{' '}
              <span className="font-semibold text-ink-heading">{data.total_pages}</span> ({data.total}{' '}
              items)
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

      {/* Item Quick-View Modal */}
      {viewingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-item-detail-title"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[16px] border border-line bg-surface p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <ReportTypeBadge reportType={viewingItem.report_type} />
                  <StatusBadge status={viewingItem.status} />
                  {viewingItem.is_hidden && <Badge variant="warning">Hidden</Badge>}
                </div>
                <h2
                  id="admin-item-detail-title"
                  className="text-section-title font-semibold text-ink-heading"
                >
                  {viewingItem.item_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewingItem(null)}
                aria-label="Close item details"
                className="flex h-10 w-10 items-center justify-center rounded-[10px] text-ink-small hover:bg-page hover:text-ink-heading cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {viewingItem.image_url ? (
              <img
                src={viewingItem.image_url}
                alt={viewingItem.item_name}
                className="w-full max-h-72 rounded-[12px] object-cover border border-line"
              />
            ) : (
              <div className="flex h-40 w-full items-center justify-center rounded-[12px] border border-line bg-page text-ink-small gap-2">
                <ImageOff className="h-5 w-5" />
                <span className="text-caption font-normal">No image uploaded</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-[12px] border border-line bg-page p-4 text-caption font-normal">
              <div>
                <span className="text-ink-small block">Category</span>
                <span className="font-semibold text-ink-heading">{viewingItem.category}</span>
              </div>
              <div>
                <span className="text-ink-small block">Date Reported</span>
                <span className="font-semibold text-ink-heading">{viewingItem.date_reported}</span>
              </div>
              <div>
                <span className="text-ink-small block">Location</span>
                <span className="font-semibold text-ink-heading">{viewingItem.location}</span>
              </div>
              <div>
                <span className="text-ink-small block">Reporter</span>
                <Link
                  to={`/admin/users/${viewingItem.user_id}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {viewingItem.reporter_name} ({viewingItem.reporter_email})
                </Link>
              </div>
            </div>

            <div>
              <h3 className="text-caption font-semibold text-ink-small uppercase tracking-wider mb-1.5">
                Description
              </h3>
              <p className="text-ui-body font-normal text-ink-body leading-relaxed whitespace-pre-wrap">
                {viewingItem.description}
              </p>
            </div>

            {viewingItem.is_hidden && viewingItem.hidden_reason && (
              <div className="rounded-[10px] border border-amber-200 bg-amber-50 p-3 text-caption font-normal text-amber-800">
                <span className="font-semibold">Hidden reason:</span> {viewingItem.hidden_reason}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line pt-4">
              <Button variant="outline" size="sm" onClick={() => setViewingItem(null)}>
                Close
              </Button>
              {viewingItem.is_hidden ? (
                <Button
                  variant="found"
                  size="sm"
                  onClick={() => {
                    setActionError(null)
                    setModalTarget({ item: viewingItem, mode: 'restore' })
                  }}
                  icon={<RotateCcw className="h-4 w-4" />}
                >
                  Restore Item
                </Button>
              ) : (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setActionError(null)
                    setModalTarget({ item: viewingItem, mode: 'hide' })
                  }}
                  icon={<EyeOff className="h-4 w-4" />}
                >
                  Hide Item
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmActionModal
        open={modalTarget !== null}
        title={modalTarget?.mode === 'hide' ? 'Hide this item?' : 'Restore this item?'}
        description={
          modalTarget?.mode === 'hide'
            ? `Hiding "${modalTarget.item.item_name}" prevents other users from seeing it and excludes it from future AI matching.`
            : `Restoring "${modalTarget?.item.item_name}" makes it visible to users and eligible for matching again.`
        }
        confirmLabel={modalTarget?.mode === 'hide' ? 'Hide Item' : 'Restore Item'}
        variant={modalTarget?.mode === 'hide' ? 'danger' : 'found'}
        showReason
        reasonLabel="Moderation note"
        reasonPlaceholder={
          modalTarget?.mode === 'hide'
            ? 'Reason for hiding (e.g. spam, duplicate, policy issue)...'
            : 'Optional note for restoring...'
        }
        loading={actionLoading}
        error={actionError}
        onCancel={() => {
          setModalTarget(null)
          setActionError(null)
        }}
        onConfirm={handleVisibilityConfirm}
      />
    </div>
  )
}
