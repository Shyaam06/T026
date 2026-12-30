import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'

export type BadgeVariant =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'purple'
  | 'outline'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  size?: 'sm' | 'md'
  dot?: boolean
  icon?: ReactNode
}

const variantStyles: Record<BadgeVariant, { container: string; dot: string }> = {
  default: {
    container: 'bg-slate-100 text-ink-body border-line',
    dot: 'bg-ink-small',
  },
  primary: {
    container: 'bg-primary-light text-primary border-indigo-200',
    dot: 'bg-primary',
  },
  success: {
    container: 'bg-found-bg text-found-text border-found-border',
    dot: 'bg-found-text',
  },
  warning: {
    container: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-600',
  },
  danger: {
    container: 'bg-lost-bg text-lost-text border-lost-border',
    dot: 'bg-lost-text',
  },
  info: {
    container: 'bg-recovered-bg text-recovered-text border-cyan-200',
    dot: 'bg-recovered-text',
  },
  purple: {
    container: 'bg-primary-light text-primary border-indigo-200',
    dot: 'bg-primary',
  },
  outline: {
    container: 'bg-surface text-ink-body border-line',
    dot: 'bg-ink-small',
  },
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ variant = 'default', size = 'sm', dot = false, icon, children, className = '', ...props }, ref) => {
    const config = variantStyles[variant] || variantStyles.default
    const sizeClasses = size === 'sm' ? 'px-2.5 py-0.5 gap-1.5' : 'px-3 py-1 gap-2'

    return (
      <span
        ref={ref}
        className={`inline-flex shrink-0 items-center rounded-full text-badge font-semibold border ${config.container} ${sizeClasses} ${className}`}
        {...props}
      >
        {dot && <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />}
        {icon && <span className="shrink-0">{icon}</span>}
        {children}
      </span>
    )
  }
)

Badge.displayName = 'Badge'
