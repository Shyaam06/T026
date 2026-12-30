import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'

export type ButtonVariant = 'primary' | 'found' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  icon?: ReactNode
  children?: ReactNode
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-white hover:bg-primary-hover active:bg-primary-hover border border-primary shadow-2xs',
  found:
    'bg-found-bg text-found-text hover:bg-[#D1FAE5] active:bg-[#A7F3D0] border border-found-border shadow-2xs',
  secondary:
    'bg-primary-light text-primary hover:bg-indigo-100 active:bg-indigo-200/70 border border-indigo-200',
  outline:
    'border border-line bg-surface text-ink-body hover:bg-slate-50 hover:border-slate-300 hover:text-ink-heading active:bg-slate-100 shadow-2xs',
  ghost:
    'text-ink-body hover:bg-slate-100 hover:text-ink-heading active:bg-slate-200/70 border border-transparent',
  danger:
    'bg-lost-text text-white hover:bg-[#9F1239] active:bg-[#881337] border border-lost-text shadow-2xs',
}

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-3.5 py-2 gap-1.5',
  md: 'min-h-[44px] px-4 py-2.5 gap-2',
  lg: 'min-h-[48px] px-6 py-3 gap-2.5',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled = false,
      icon,
      children,
      className = '',
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`inline-flex items-center justify-center rounded-[10px] text-ui-body font-medium transition-all duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
        ) : icon ? (
          <span className="shrink-0">{icon}</span>
        ) : null}
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'
