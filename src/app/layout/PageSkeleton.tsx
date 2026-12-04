/** Esqueleto de carga mientras se descarga el código de una pantalla. */
export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-4 p-4" aria-busy="true">
      <div className="h-8 w-48 rounded-lg bg-surface-muted" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-surface-muted" />
        ))}
      </div>
      <div className="h-64 rounded-2xl bg-surface-muted" />
    </div>
  )
}
