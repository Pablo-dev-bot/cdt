import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useChartTheme } from '@/shared/hooks/useChartTheme'
import { t } from '@/shared/i18n'
import { formatMes, formatPesos, formatPesosCompacto } from '@/shared/lib/format'
import { usePortfolio } from '../../hooks/portfolioContext'
import { ChartCard, ChartTooltipBox } from '@/shared/charts'

/** Columnas: capital activo que vence cada mes (una sola serie). */
export function MaturitiesChart() {
  const { vencimientos } = usePortfolio()
  const theme = useChartTheme()
  const data = vencimientos.map((v) => ({ ...v, etiqueta: formatMes(v.mes) }))
  const c = t.dashboard.charts.maturities

  return (
    <ChartCard
      title={c.title}
      description={c.description}
      table={{
        caption: c.title,
        headers: [c.month, c.capital, c.interest, c.count],
        rows: data.map((d) => [
          d.etiqueta,
          formatPesos(d.capital),
          formatPesos(d.interesesNetos),
          String(d.cantidad),
        ]),
      }}
    >
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={theme.grid} />
            <XAxis
              dataKey="etiqueta"
              tick={{ fill: theme.muted, fontSize: 11 }}
              axisLine={{ stroke: theme.axis }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              width={64}
              tickFormatter={(v: number) => formatPesosCompacto(v)}
              tick={{ fill: theme.muted, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: theme.grid, opacity: 0.5 }}
              content={({ active, activeIndex }) => {
                const d = active ? data[Number(activeIndex)] : undefined
                return d ? (
                  <ChartTooltipBox
                    title={d.etiqueta}
                    rows={[
                      { label: c.capital, value: formatPesos(d.capital), color: theme.series[0] },
                      { label: c.interest, value: formatPesos(d.interesesNetos) },
                      { label: c.count, value: String(d.cantidad) },
                    ]}
                  />
                ) : null
              }}
            />
            <Bar
              dataKey="capital"
              fill={theme.series[0]}
              maxBarSize={24}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}
