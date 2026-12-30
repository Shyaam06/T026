import type { ItemStatus, MatchStatus, ReportType } from '@/types'
import { getMatchStatusLabel } from '@/utils/matchDisplay'

const STATUS_CONFIG: Record<
  ItemStatus,
  { label: string; classes: string; dot: string }
> = {
  ACTIVE: {
    label: 'Active',
    classes: 'bg-found-bg text-found-text border-found-border',
    dot: 'bg-found-text animate-pulse',
  },
  MATCHED: {
    label: 'Match Found',
    classes: 'bg-primary-light text-primary border-indigo-200',
    dot: 'bg-primary',
  },
  CLAIMED: {
    label: 'Claimed',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-600',
  },
  RECOVERED: {
    label: 'Recovered',
    classes: 'bg-recovered-bg text-recovered-text border-cyan-200',
    dot: 'bg-recovered-text',
  },
  CLOSED: {
    label: 'Closed',
    classes: 'bg-slate-100 text-ink-body border-line',
    dot: 'bg-ink-small',
  },
}

const REPORT_TYPE_CONFIG: Record<ReportType, { classes: string; dot: string }> = {
  LOST: {
    classes: 'bg-lost-bg text-lost-text border-lost-border',
    dot: 'bg-lost-text',
  },
  FOUND: {
    classes: 'bg-found-bg text-found-text border-found-border',
    dot: 'bg-found-text',
  },
}

const MATCH_STATUS_CONFIG: Record<MatchStatus, { classes: string; dot: string }> = {
  POTENTIAL: {
    classes: 'bg-primary-light text-primary border-indigo-200',
    dot: 'bg-primary',
  },
  CONFIRMED: {
    classes: 'bg-found-bg text-found-text border-found-border',
    dot: 'bg-found-text',
  },
  REJECTED: {
    classes: 'bg-lost-bg text-lost-text border-lost-border',
    dot: 'bg-lost-text',
  },
}

export function StatusBadge({
  status,
  size = 'sm',
  className = '',
}: {
  status: ItemStatus
  size?: 'sm' | 'md'
  className?: string
}) {
  const config = STATUS_CONFIG[status] || {
    label: status,
    classes: 'bg-slate-100 text-ink-body border-line',
    dot: 'bg-ink-small',
  }

  const sizeClasses = size === 'sm' ? 'px-2.5 py-0.5' : 'px-3 py-1'

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border text-badge font-semibold ${config.classes} ${sizeClasses} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  )
}

export function ReportTypeBadge({
  reportType,
  className = '',
}: {
  reportType: ReportType
  className?: string
}) {
  const config = REPORT_TYPE_CONFIG[reportType]
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-badge font-semibold uppercase ${config.classes} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {reportType}
    </span>
  )
}

export function MatchStatusBadge({
  status,
  className = '',
}: {
  status?: MatchStatus | null
  className?: string
}) {
  const normalized: MatchStatus = status === 'CONFIRMED' || status === 'REJECTED' ? status : 'POTENTIAL'
  const config = MATCH_STATUS_CONFIG[normalized]
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-badge font-semibold ${config.classes} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {getMatchStatusLabel(normalized)}
    </span>
  )
}
