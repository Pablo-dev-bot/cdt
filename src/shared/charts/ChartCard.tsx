import { RiTableLine } from '@remixicon/react'
import { useId, type ReactNode } from 'react'
import { t } from '@/shared/i18n'
import { Card } from '@/shared/ui'

export interface ChartTable {
  caption: string
  headers: string[]
  rows: string[][]
}

interface ChartCardProps {
  title: string
  description?: string
  /** Leyenda HTML (siempre con texto: la identidad nunca va solo por color). */
  legend?: ReactNode
  /** Equivalente accesible de la gráfica: todos sus valores en una tabla. */
  table: ChartTable
  children: ReactNode
  footer?: ReactNode
}

/**
 * Contenedor de gráfica: título, descripción, leyenda, la gráfica y su
 * "gemela" en tabla (los tooltips mejoran, nunca son la única vía al dato).
 */
export function ChartCard({ title, description, legend, table, children, footer }: ChartCardProps) {
  const titleId = useId()
  return (
    <Card aria-labelledby={titleId} className="flex h-full flex-col">
      <h2 id={titleId} className="font-semibold">
        {title}
      </h2>
      {description && <p className="mt-0.5 text-sm text-fg-muted">{description}</p>}
      {legend && <div className="mt-3">{legend}</div>}
      <div className="mt-3">{children}</div>
      {footer && <div className="mt-3">{footer}</div>}
      <details className="group mt-auto pt-3">
        <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-medium text-fg-muted hover:text-fg">
          <RiTableLine size={16} aria-hidden="true" />
          {t.charts.viewTable}
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{table.caption}</caption>
            <thead>
              <tr className="text-left text-xs text-fg-muted">
                {table.headers.map((h, i) => (
                  <th key={h} scope="col" className={i === 0 ? 'py-1.5' : 'py-1.5 text-right'}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {table.rows.map((row) => (
                <tr key={row.join('|')}>
                  {row.map((cell, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" className="py-1.5 text-left font-normal">
                        {cell}
                      </th>
                    ) : (
                      <td key={i} className="tabular py-1.5 text-right">
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Card>
  )
}

interface TooltipRow {
  label: string
  value: string
  /** Color de la serie: se muestra como trazo corto, nunca en el texto. */
  color?: string
}

/** Contenido de tooltip: el valor manda, la etiqueta acompaña. */
export function ChartTooltipBox({ title, rows }: { title: string; rows: TooltipRow[] }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-fg-muted">{title}</p>
      <ul className="space-y-0.5">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center gap-2">
            {row.color && (
              <span
                aria-hidden="true"
                className="inline-block h-0.5 w-3 rounded-full"
                style={{ backgroundColor: row.color }}
              />
            )}
            <span className="tabular text-sm font-semibold text-fg">{row.value}</span>
            <span className="text-fg-muted">{row.label}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
