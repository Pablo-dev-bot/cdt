import { ProjectionChart } from '@/shared/charts'
import { fmt, t } from '@/shared/i18n'
import { formatPesos, formatPesosCompacto, formatTasaEA } from '@/shared/lib/format'
import { usePortfolio } from '../../hooks/portfolioContext'

/** Crecimiento proyectado del portafolio a 5 años, con hitos a 1, 3 y 5 años. */
export function GrowthChart() {
  const { proyeccion, settings, resumen } = usePortfolio()
  const g = t.dashboard.charts.growth
  const tasa = formatTasaEA(resumen.tasaPromedioPonderada ?? 0)

  return (
    <ProjectionChart
      title={g.title}
      description={
        settings.aporteMensual > 0
          ? fmt(g.description, { aporte: formatPesos(settings.aporteMensual), tasa })
          : fmt(g.descriptionNoContribution, { tasa })
      }
      serie={proyeccion.serie}
      footer={
        <dl className="grid grid-cols-3 gap-2">
          {proyeccion.hitos.map(({ anios, punto }) => (
            <div key={anios} className="rounded-xl bg-surface-muted p-2.5">
              <dt className="text-xs text-fg-muted">
                {anios === 1 ? g.inYear : fmt(g.inYears, { n: anios })}
              </dt>
              <dd className="text-sm font-semibold break-words sm:text-base">
                {formatPesosCompacto(punto.saldo)}
              </dd>
              <dd className="text-[11px] leading-tight text-fg-muted">
                {fmt(g.interest, { monto: formatPesosCompacto(punto.interesesNetos) })}
              </dd>
            </div>
          ))}
        </dl>
      }
    />
  )
}
