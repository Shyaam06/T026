import { useEffect, useState } from 'react'
import { AlertCircle, ShieldAlert, X } from 'lucide-react'
import { Button, type ButtonVariant } from '@/components/ui/Button'

interface ConfirmActionModalProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  variant?: ButtonVariant
  showReason?: boolean
  requireReason?: boolean
  reasonLabel?: string
  reasonPlaceholder?: string
  loading?: boolean
  error?: string | null
  onCancel: () => void
  onConfirm: (reason: string) => Promise<void> | void
}

export function ConfirmActionModal({
  open,
  title,
  description,
  confirmLabel,
  variant = 'danger',
  showReason = false,
  requireReason = false,
  reasonLabel = 'Reason',
  reasonPlaceholder = 'Enter a short explanation for the audit log...',
  loading = false,
  error = null,
  onCancel,
  onConfirm,
}: ConfirmActionModalProps) {
  const [reason, setReason] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setReason('')
      setValidationError(null)
    }
  }, [open])

  if (!open) return null

  const iconTone =
    variant === 'danger'
      ? 'bg-lost-bg border-lost-border text-lost-text'
      : variant === 'found'
        ? 'bg-found-bg border-found-border text-found-text'
        : 'bg-primary-light border-indigo-200 text-primary'

  async function handleConfirm() {
    const trimmed = reason.trim()
    if (requireReason && !trimmed) {
      setValidationError('Please enter a reason before continuing.')
      return
    }
    setValidationError(null)
    await onConfirm(trimmed)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-[16px] border border-line bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border ${iconTone}`}
            >
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="admin-confirm-dialog-title"
                className="text-section-title font-semibold text-ink-heading leading-snug"
              >
                {title}
              </h2>
              <p className="mt-1 text-caption font-normal text-ink-body leading-relaxed">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-ink-small hover:bg-page hover:text-ink-heading cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {showReason && (
          <div className="mt-4">
            <label
              htmlFor="admin-action-reason"
              className="block text-caption font-semibold text-ink-heading mb-1.5"
            >
              {reasonLabel}{' '}
              {requireReason ? (
                <span className="text-lost-text">*</span>
              ) : (
                <span className="text-ink-small font-normal">(optional)</span>
              )}
            </label>
            <textarea
              id="admin-action-reason"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                if (validationError) setValidationError(null)
              }}
              placeholder={reasonPlaceholder}
              className="w-full rounded-[10px] border border-line bg-page px-3.5 py-2.5 text-ui-body font-normal text-ink-heading placeholder:text-ink-small focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        )}

        {(validationError || error) && (
          <div className="mt-3 flex items-start gap-2 rounded-[10px] border border-lost-border bg-lost-bg p-3 text-caption font-normal text-lost-text">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{validationError || error}</span>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" disabled={loading} onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant={variant}
            size="sm"
            loading={loading}
            onClick={() => void handleConfirm()}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
