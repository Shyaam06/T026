import { useEffect, useState, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ImageOff,
  Search,
  PackageSearch,
  Plus,
  MapPin,
  Calendar,
  Eye,
  Sparkles,
  RotateCcw,
  User as UserIcon,
  Users,
} from 'lucide-react'
import { AppLayout } from '@/layouts/AppLayout'
import { useAuth } from '@/hooks/useAuth'
import { ReportTypeBadge, StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { api } from '@/services/api'
import type { Item, ItemStatus, ReportType } from '@/types'

type TypeFilter = 'ALL' | ReportType
type StatusFilter = 'ALL' | ItemStatus

type ScopeFilter = 'all' | 'mine'

function parseInitialTab(typeParam: string | null): TypeFilter {
  if (typeParam === 'LOST' || typeParam === 'FOUND') return typeParam
  return 'ALL'
}

function parseInitialScope(scopeParam: string | null): ScopeFilter {
  if (scopeParam === 'mine') return 'mine'
  return 'all'
}

export default function MyItems() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [scope, setScope] = useState<ScopeFilter>(() => parseInitialScope(searchParams.get('scope')))
  const [tab, setTab] = useState<TypeFilter>(() => parseInitialTab(searchParams.get('type')))
  const [items, setItems] = useState<Item[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>('ALL')

  useEffect(() => {
    const paramTab = parseInitialTab(searchParams.get('type'))
    const paramScope = parseInitialScope(searchParams.get('scope'))
    setTab(paramTab)
    setScope(paramScope)
  }, [searchParams])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    api
      .get<Item[]>(scope === 'mine' ? '/items/mine' : '/items')
      .then((res) => {
        if (!cancelled) setItems(res.data || [])
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [scope])

  function switchScope(nextScope: ScopeFilter) {
    setScope(nextScope)
    const nextParams = new URLSearchParams(searchParams)
    if (nextScope === 'all') {
      nextParams.delete('scope')
    } else {
      nextParams.set('scope', 'mine')
    }
    setSearchParams(nextParams)
  }

  function switchTab(next: TypeFilter) {
    setTab(next)
    const nextParams = new URLSearchParams(searchParams)
    if (next === 'ALL') {
      nextParams.delete('type')
    } else {
      nextParams.set('type', next)
    }
    setSearchParams(nextParams)
  }

  function resetFilters() {
    setSearchQuery('')
    setSelectedCategory('ALL')
    setSelectedStatus('ALL')
  }

  const counts = useMemo(() => {
    const list = items || []
    return {
      ALL: list.length,
      LOST: list.filter((i) => i.report_type === 'LOST').length,
      FOUND: list.filter((i) => i.report_type === 'FOUND').length,
    }
  }, [items])

  const availableCategories = useMemo(() => {
    if (!items) return []
    const relevant = tab === 'ALL' ? items : items.filter((i) => i.report_type === tab)
    return Array.from(new Set(relevant.map((i) => i.category)))
  }, [items, tab])

  const filteredItems = useMemo(() => {
    if (!items) return []
    const q = searchQuery.trim().toLowerCase()
    return items.filter((item) => {
      if (tab !== 'ALL' && item.report_type !== tab) return false
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false
      if (selectedStatus !== 'ALL' && item.status !== selectedStatus) return false
      if (q) {
        const hit =
          item.item_name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q) ||
          (item.reporter_name || '').toLowerCase().includes(q)
        if (!hit) return false
      }
      return true
    })
  }, [items, tab, searchQuery, selectedCategory, selectedStatus])

  const hasActiveFilters =
    searchQuery.trim() !== '' || selectedCategory !== 'ALL' || selectedStatus !== 'ALL'

  return (
    <AppLayout>
      <div className="space-y-6 pb-12">
        {/* Clean Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-line pb-6">
          <div>
            <p className="text-badge font-semibold uppercase tracking-wider text-primary">
              Community &amp; Personal Reports
            </p>
            <h1 className="mt-1 text-page-title font-bold tracking-tight text-ink-heading leading-tight">
              {scope === 'mine' ? 'My Reports' : 'All Lost & Found Reports'}
            </h1>
            <p className="mt-1 text-ui-body font-medium text-ink-small">
              {scope === 'mine'
                ? 'Review your reported items, monitor recovery statuses, and inspect AI matches.'
                : 'Browse lost and found items and photos uploaded across all accounts.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link to="/report/lost">
              <Button variant="primary" size="md" icon={<Plus className="h-4 w-4" />}>
                Report Lost
              </Button>
            </Link>
            <Link to="/report/found">
              <Button
                variant="found"
                size="md"
                icon={<PackageSearch className="h-4 w-4 text-found-text" />}
              >
                Report Found
              </Button>
            </Link>
          </div>
        </div>

        {/* Scope Switcher + Unified Filter Bar */}
        <div className="flex flex-col gap-3">
          <div className="inline-flex flex-wrap p-1 rounded-[12px] border border-line bg-surface w-full sm:w-fit gap-1">
            <button
              type="button"
              onClick={() => switchScope('all')}
              className={`flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-[10px] px-4 py-2 text-ui-body font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                scope === 'all'
                  ? 'bg-obsidian text-white'
                  : 'text-ink-body hover:text-ink-heading hover:bg-page'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>All Accounts</span>
            </button>
            <button
              type="button"
              onClick={() => switchScope('mine')}
              className={`flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-[10px] px-4 py-2 text-ui-body font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                scope === 'mine'
                  ? 'bg-obsidian text-white'
                  : 'text-ink-body hover:text-ink-heading hover:bg-page'
              }`}
            >
              <UserIcon className="h-4 w-4" />
              <span>My Uploads</span>
            </button>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Type Tabs */}
          <div className="inline-flex flex-wrap p-1 rounded-[12px] border border-line bg-surface w-full sm:w-fit gap-1">
            <button
              type="button"
              onClick={() => switchTab('ALL')}
              className={`flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-[10px] px-3.5 py-2 text-ui-body font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                tab === 'ALL'
                  ? 'bg-primary-light text-primary border border-indigo-200'
                  : 'text-ink-body hover:text-ink-heading hover:bg-page border border-transparent'
              }`}
            >
              <span>All</span>
              {items && (
                <span className="rounded-full bg-surface px-2 py-0.5 text-badge font-semibold text-ink-heading border border-line">
                  {counts.ALL}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => switchTab('LOST')}
              className={`flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-[10px] px-3.5 py-2 text-ui-body font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                tab === 'LOST'
                  ? 'bg-lost-bg text-lost-text border border-lost-border'
                  : 'text-ink-body hover:text-ink-heading hover:bg-page border border-transparent'
              }`}
            >
              <Search className="h-4 w-4" />
              <span>Lost</span>
              {items && (
                <span className="rounded-full bg-surface px-2 py-0.5 text-badge font-semibold text-lost-text border border-lost-border">
                  {counts.LOST}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => switchTab('FOUND')}
              className={`flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-[10px] px-3.5 py-2 text-ui-body font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                tab === 'FOUND'
                  ? 'bg-found-bg text-found-text border border-found-border'
                  : 'text-ink-body hover:text-ink-heading hover:bg-page border border-transparent'
              }`}
            >
              <PackageSearch className="h-4 w-4" />
              <span>Found</span>
              {items && (
                <span className="rounded-full bg-surface px-2 py-0.5 text-badge font-semibold text-found-text border border-found-border">
                  {counts.FOUND}
                </span>
              )}
            </button>
          </div>

          {/* Search & Dropdown Filters */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 flex-1 lg:justify-end">
            <div className="relative flex-1 min-w-0 sm:max-w-xs">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-ink-small" />
              <input
                type="text"
                placeholder="Search item, location, or uploader..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[44px] rounded-[10px] border border-line bg-surface pl-10 pr-3.5 py-2 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {availableCategories.length > 0 && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Filter by category"
                className="w-full sm:w-auto min-h-[44px] rounded-[10px] border border-line bg-surface px-3.5 py-2 text-ui-body font-medium text-ink-heading focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
              >
                <option value="ALL">All Categories</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as StatusFilter)}
              aria-label="Filter by status"
              className="w-full sm:w-auto min-h-[44px] rounded-[10px] border border-line bg-surface px-3.5 py-2 text-ui-body font-medium text-ink-heading focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="MATCHED">Matched</option>
              <option value="CLAIMED">Claimed</option>
              <option value="RECOVERED">Recovered</option>
              <option value="CLOSED">Closed</option>
            </select>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetFilters}
                icon={<RotateCcw className="h-4 w-4" />}
              >
                Reset
              </Button>
            )}
          </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="flex items-start gap-3 rounded-[16px] border border-lost-border bg-lost-bg p-4 text-ui-body text-lost-text">
            <AlertCircle className="h-5 w-5 shrink-0 text-lost-text mt-0.5" />
            <div>
              <p className="font-semibold">Unable to load reports</p>
              <p className="text-caption font-normal text-lost-text mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Loading Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i}>
                <Skeleton className="h-44 w-full rounded-[10px]" />
                <div className="mt-4 space-y-3">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-11 w-full rounded-[10px]" />
                </div>
              </Card>
            ))}
          </div>
        ) : filteredItems.length > 0 ? (
          /* Clean Reports Grid */
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <Card
                key={item.id}
                hover
                className="group flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  {/* Cover Image inside padded Card */}
                  <div className="h-44 w-full overflow-hidden rounded-[10px] border border-line bg-page">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.item_name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-ink-small">
                        <ImageOff className="h-8 w-8" />
                      </div>
                    )}
                  </div>

                  {/* Unified Status & Type Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <ReportTypeBadge reportType={item.report_type} />
                      <Badge variant="default" size="sm">
                        {item.category}
                      </Badge>
                    </div>
                    <StatusBadge status={item.status} size="sm" />
                  </div>

                  {/* Body */}
                  <div>
                    <h3 className="text-item-name font-semibold text-ink-heading group-hover:text-primary transition-colors line-clamp-2">
                      {item.item_name}
                    </h3>

                    <p className="mt-1.5 text-ui-body font-medium text-ink-body line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="mt-3 flex items-center gap-1.5 text-caption font-medium text-ink-body">
                      <UserIcon className="h-4 w-4 text-primary shrink-0" />
                      <span className="truncate">
                        Uploaded by {item.reporter_name || 'Community Member'}
                      </span>
                      {user?.id === item.user_id && (
                        <Badge variant="primary" size="sm">
                          You
                        </Badge>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-caption font-normal text-ink-small">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <MapPin className="h-4 w-4 text-ink-small shrink-0" />
                        <span className="truncate">{item.location}</span>
                      </span>
                      <span className="flex items-center gap-1 shrink-0">
                        <Calendar className="h-4 w-4 text-ink-small" />
                        {new Date(item.date_reported).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Direct Actions */}
                {user?.id === item.user_id ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link to={`/items/${item.id}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        icon={<Eye className="h-4 w-4" />}
                      >
                        Details
                      </Button>
                    </Link>
                    <Link to={`/matches/${item.id}`}>
                      <Button
                        variant={item.status === 'MATCHED' ? 'primary' : 'secondary'}
                        size="sm"
                        className="w-full"
                        icon={<Sparkles className="h-4 w-4" />}
                      >
                        Matches
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <Link to={`/items/${item.id}`} className="block">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      icon={<Eye className="h-4 w-4" />}
                    >
                      View Photo &amp; Details
                    </Button>
                  </Link>
                )}
              </Card>
            ))}
          </div>
        ) : items && items.length > 0 && hasActiveFilters ? (
          <EmptyState
            title="No reports match your filters"
            description="Try clearing your search keyword, category, or status filter."
            action={
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Clear Filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={tab === 'FOUND' ? <PackageSearch className="h-7 w-7" /> : <Search className="h-7 w-7" />}
            title={
              tab === 'ALL'
                ? 'No reports yet'
                : `No ${tab === 'LOST' ? 'lost' : 'found'} items reported yet`
            }
            description={
              tab === 'FOUND'
                ? 'Found an item on campus? Log it here so the owner can verify and reclaim it.'
                : 'File a lost or found item report to let AI match it automatically.'
            }
            action={
              <Link to={tab === 'FOUND' ? '/report/found' : '/report/lost'}>
                <Button
                  variant={tab === 'FOUND' ? 'found' : 'primary'}
                  size="md"
                  icon={<Plus className="h-4 w-4" />}
                >
                  Report {tab === 'FOUND' ? 'Found' : 'Lost'} Item
                </Button>
              </Link>
            }
          />
        )}
      </div>
    </AppLayout>
  )
}
