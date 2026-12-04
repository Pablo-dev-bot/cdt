import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { useChartTheme } from '@/shared/hooks/useChartTheme'
import { t } from '@/shared/i18n'
import { formatPesos, formatPorcentaje } from '@/shared/lib/format'
import { usePortfolio } from '../../hooks/portfolioContext'
import { ChartCard, ChartTooltipBox } from '@/shared/charts'

/** Donut: capital activo por banco, con el color de cada banco y leyenda con %. */
export function BankShareChart() {
  const { distribucion, resumen } = usePortfolio()
  const theme = useChartTheme()
  const data = distribucion.map((d) => ({
    ...d,
    nombre: d.nombre ?? t.cdt.list.unknownBank,
    fill: d.color ?? theme.muted,
  }))

  return (
    <ChartCard
      title={t.dashboard.charts.byBank.title}
      description={t.dashboard.charts.byBank.description}
      table={{
        caption: t.dashboard.charts.byBank.title,
        headers: [
          t.dashboard.charts.byBank.bank,
          t.dashboard.charts.byBank.capital,
          t.dashboard.charts.byBank.share,
        ],
        rows: data.map((d) => [
          d.nombre,
          formatPesos(d.capital),
          formatPorcentaje(d.participacion, { decimales: 1 }),
        ]),
      }}
      legend={
        <ul className="grid grid-cols-1 gap-1.5 text-sm">
          {data.map((d) => (
            <li key={d.institucionId} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-3 shrink-0 rounded-sm"
                style={{ backgroundColor: d.fill }}
              />
              <span className="min-w-0 flex-1 truncate">{d.nombre}</span>
              <span className="tabular text-fg-muted">
                {formatPorcentaje(d.participacion, { decimales: 0 })}
              </span>
              <span className="tabular shrink-0 text-right font-medium">
                {formatPesos(d.capital)}
              </span>
            </li>
          ))}
        </ul>
      }
    >
      <div className="relative h-56">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="capital"
              nameKey="nombre"
              innerRadius="62%"
              outerRadius="92%"
              stroke={theme.surface}
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Tooltip
              content={({ active, activeIndex }) => {
                const d = active ? data[Number(activeIndex)] : undefined
                return d ? (
                  <ChartTooltipBox
                    title={d.nombre}
                    rows={[
                      { label: t.dashboard.charts.byBank.capital, value: formatPesos(d.capital) },
                      {
                        label: t.dashboard.charts.byBank.share,
                        value: formatPorcentaje(d.participacion, { decimales: 1 }),
                      },
                    ]}
                  />
                ) : null
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-fg-muted">{t.dashboard.charts.byBank.total}</span>
          <span className="text-base font-semibold">{formatPesos(resumen.capitalInvertido)}</span>
        </div>
      </div>
    </ChartCard>
  )
}
