import { RiAlarmWarningLine } from '@remixicon/react'
import { useChartTheme } from '@/shared/hooks/useChartTheme'
import { fmt, t } from '@/shared/i18n'
import { formatFecha, formatPorcentaje } from '@/shared/lib/format'
import { usePortfolio } from '../../hooks/portfolioContext'
import { ChartCard } from '@/shared/charts'

/**
 * Barras horizontales en HTML: tasa E.A. que ofrece hoy cada banco del catálogo.
 * Una sola serie (un color); el nombre completo va sobre cada barra (nada de
 * nombres recortados e iguales en el eje) y el valor en la punta. Una línea
 * vertical marca tu tasa promedio ponderada.
 */
export function RatesByBankChart() {
  const { tasasBancos, resumen } = usePortfolio()
  const theme = useChartTheme()
  const promedio = resumen.tasaPromedioPonderada
  const max = Math.max(...tasasBancos.map((b) => b.tasaEA), promedio ?? 0, 0.0001)
  const pct = (rate: number) => `${String((rate / max) * 100)}%`
  const c = t.dashboard.charts.rates

  return (
    <ChartCard
      title={c.title}
      description={c.description}
      table={{
        caption: c.title,
        headers: [c.bank, c.rate, c.updated],
        rows: tasasBancos.map((b) => [
          b.nombre,
          formatPorcentaje(b.tasaEA),
          b.desactualizada
            ? `${formatFecha(b.fechaActualizacionTasa)} (${c.stale})`
            : formatFecha(b.fechaActualizacionTasa),
        ]),
      }}
    >
      {tasasBancos.length === 0 ? (
        <p className="text-sm text-fg-muted">{c.empty}</p>
      ) : (
        <div className="relative pt-5">
          {promedio !== null && (
            // Carril superior para la etiqueta del promedio; 4.5rem a la derecha = columna del valor.
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-[4.5rem] left-0 h-5"
            >
              <span
                className="absolute top-0 -translate-x-1/2 text-[11px] whitespace-nowrap text-fg-muted"
                style={{ left: `min(max(${pct(promedio)}, 3rem), calc(100% - 3rem))` }}
              >
                {fmt(c.average, { tasa: formatPorcentaje(promedio) })}
              </span>
            </div>
          )}
          <ul className="space-y-3">
            {tasasBancos.map((b) => (
              <li key={b.id}>
                <p className="flex items-center gap-1.5 text-sm">
                  <span className="min-w-0 truncate">{b.nombre}</span>
                  {b.desactualizada && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-warn">
                      <RiAlarmWarningLine size={14} aria-hidden="true" />
                      {c.stale}
                    </span>
                  )}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <div className="relative flex-1">
                    <div
                      className="h-3 rounded-r-[4px]"
                      style={{ width: pct(b.tasaEA), backgroundColor: theme.series[0] }}
                    />
                    {promedio !== null && (
                      <div
                        aria-hidden="true"
                        className="absolute -top-1 -bottom-1 w-px"
                        style={{ left: pct(promedio), backgroundColor: theme.text }}
                      />
                    )}
                  </div>
                  <span className="tabular w-16 shrink-0 text-right text-sm font-medium">
                    {formatPorcentaje(b.tasaEA)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  )
}
