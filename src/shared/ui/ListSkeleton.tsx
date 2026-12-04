import { t } from '@/shared/i18n'

/** Esqueleto de carga para listas de tarjetas. */
export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label={t.common.loading} className="animate-pulse space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-28 rounded-2xl bg-surface-muted" />
      ))}
    </div>
  )
}
