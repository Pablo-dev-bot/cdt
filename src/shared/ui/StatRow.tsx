import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface StatRowProps {
  label: string
  value: ReactNode
  emphasis?: boolean
  tone?: 'gain' | 'risk' | 'default'
}

/** Fila etiqueta/valor para resúmenes numéricos (lista de definición). */
export function StatRow({ label, value, emphasis = false, tone = 'default' }: StatRowProps) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className="text-sm text-fg-muted">{label}</dt>
      <dd
        className={cn(
          'tabular text-right',
          emphasis ? 'text-lg font-bold' : 'text-sm font-semibold',
          tone === 'gain' && 'text-gain',
          tone === 'risk' && 'text-risk',
        )}
      >
        {value}
      </dd>
    </div>
  )
}
