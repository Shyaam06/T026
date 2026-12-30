import { Loader2 } from 'lucide-react'

interface GoogleSignInButtonProps {
  onClick: () => void
  loading?: boolean
  disabled?: boolean
  label?: string
}

export function GoogleSignInButton({
  onClick,
  loading = false,
  disabled = false,
  label = 'Continue with Google',
}: GoogleSignInButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading || disabled}
      className="flex w-full min-h-[44px] items-center justify-center gap-3 rounded-[10px] border border-line bg-surface px-4 py-2.5 text-ui-body font-medium text-ink-heading shadow-2xs hover:bg-slate-50 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
      ) : (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.08.72-2.45 1.16-4.23 1.16-3.25 0-6-2.2-6.98-5.15H1.01v3.14C3.05 21.19 7.21 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.02 14c-.25-.72-.39-1.49-.39-2.29s.14-1.57.39-2.29V6.28H1.01A11.98 11.98 0 0 0 0 11.71c0 1.94.46 3.77 1.01 5.43L5.02 14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.81 1.01 6.28l4.01 3.14C6 6.95 8.75 4.75 12 4.75Z"
          />
        </svg>
      )}
      <span>{loading ? 'Redirecting to Google...' : label}</span>
    </button>
  )
}
