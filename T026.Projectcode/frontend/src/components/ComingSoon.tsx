import { Construction } from 'lucide-react'

export function ComingSoon({ title, phase }: { title: string; phase: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-line bg-surface p-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-amber-50 text-amber-700 border border-amber-200">
        <Construction className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-section-title font-semibold text-ink-heading">{title}</h2>
      <p className="mt-2 max-w-sm text-ui-body font-medium text-ink-small">
        This feature is not implemented yet. It's planned for{' '}
        <span className="font-semibold text-ink-heading">{phase}</span>.
      </p>
    </div>
  )
}
