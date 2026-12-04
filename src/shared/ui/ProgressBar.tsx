import { cn } from '@/shared/lib/cn'

interface ProgressBarProps {
  /** Entre 0 y 1. */
  value: number
  label: string
  /** Texto legible del valor, p. ej. "Día 60 de 180". */
  valueText?: string
  className?: string
}

export function ProgressBar({ value, label, valueText, className }: ProgressBarProps) {
  const percent = Math.round(Math.min(Math.max(value, 0), 1) * 100)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={valueText}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-surface-muted', className)}
    >
      <div
        className="h-full rounded-full bg-brand transition-all"
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
