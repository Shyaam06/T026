import { type ReactNode } from 'react'
import { FolderOpen } from 'lucide-react'

export interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[16px] border border-dashed border-line bg-surface p-6 sm:p-10 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-[10px] bg-primary-light text-primary border border-indigo-200">
        {icon || <FolderOpen className="h-7 w-7 stroke-[1.5]" />}
      </div>
      <h3 className="mt-4 text-section-title font-semibold text-ink-heading">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-ui-body font-medium text-ink-small leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
