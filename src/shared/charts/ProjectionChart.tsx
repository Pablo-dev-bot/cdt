import type { ReactNode } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { PuntoProyeccion } from '@/domain/finance'
import { useChartTheme } from '@/shared/hooks/useChartTheme'
import { fmt, t } from '@/shared/i18n'
import { formatPesos, formatPesosCompacto } from '@/shared/lib/format'
import { ChartCard, ChartTooltipBox } from './ChartCard'
import { niceCeil, yearTicks } from './ticks'

interface ProjectionChartProps {
  title: string
  description?: string
  serie: readonly PuntoProyeccion[]
  /** Meta de ahorro: línea horizontal de referencia (opcional). */
  meta?: number
  footer?: ReactNode
}

/**
 * Proyección mes a mes: saldo, capital aportado y saldo en pesos de hoy.
 * Tres series en UN solo eje, leyenda con trazos, tooltip con cruz y tabla
 * anual equivalente. La usan el dashboard y el simulador.
 */
export function ProjectionChart({ title, description, serie, meta, footer }: ProjectionChartProps) {
  const theme = useChartTheme()
  const p = t.charts.projection
  const meses = serie[serie.length - 1]?.mes ?? 0
  const ticks = yearTicks(meses)
  const series = [
    { key: 'saldo', label: p.balance, color: theme.series[0] },
    { key: 'aportado', label: p.contributed, color: theme.series[1] },
    { key: 'saldoReal', label: p.real, color: theme.series[2] },
  ] as const
  const mesLabel = (m: number) => (m === 0 ? p.today : fmt(p.year, { n: m / 12 }))
  const showMeta = meta !== undefined && meta > 0
  const yMax = niceCeil(Math.max(...serie.map((s) => s.saldo), showMeta ? meta : 0))

  return (
    <ChartCard
      title={title}
      {...(description ? { description } : {})}
      legend={
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block h-0.5 w-4 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              {s.label}
            </li>
          ))}
        </ul>
      }
      table={{
        caption: title,
        headers: [p.month, ...series.map((s) => s.label)],
        rows: ticks.flatMap((m) => {
          const punto = serie[m]
          return punto
            ? [
                [
                  mesLabel(m),
                  formatPesos(punto.saldo),
                  formatPesos(punto.aportado),
                  formatPesos(punto.saldoReal),
                ],
              ]
            : []
        }),
      }}
      footer={footer}
    >
      <div className="h-60">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={[...serie]} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={theme.grid} />
            <XAxis
              dataKey="mes"
              type="number"
              domain={[0, meses]}
              ticks={ticks}
              tickFormatter={mesLabel}
              tick={{ fill: theme.muted, fontSize: 11 }}
              axisLine={{ stroke: theme.axis }}
              tickLine={false}
            />
            <YAxis
              width={64}
              domain={[0, yMax]}
              tickCount={5}
              allowDecimals={false}
              tickFormatter={(v: number) => formatPesosCompacto(v)}
              tick={{ fill: theme.muted, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ stroke: theme.axis, strokeWidth: 1 }}
              content={({ active, activeIndex }) => {
                const punto = active ? serie[Number(activeIndex)] : undefined
                return punto ? (
                  <ChartTooltipBox
                    title={punto.mes === 0 ? p.today : fmt(p.monthN, { n: punto.mes })}
                    rows={series.map((s) => ({
                      label: s.label,
                      value: formatPesos(punto[s.key]),
                      color: s.color,
                    }))}
                  />
                ) : null
              }}
            />
            {showMeta && (
              <ReferenceLine
                y={meta}
                stroke={theme.muted}
                strokeWidth={1}
                label={{
                  value: fmt(p.goal, { monto: formatPesosCompacto(meta) }),
                  position: 'insideTopLeft',
                  fill: theme.muted,
                  fontSize: 11,
                }}
              />
            )}
            {series.map((s) => (
              <Line
                key={s.key}
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                dot={false}
                activeDot={{ r: 4, stroke: theme.surface, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}
