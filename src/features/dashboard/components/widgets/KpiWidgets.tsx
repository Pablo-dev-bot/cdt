import {
  RiArrowDownLine,
  RiCalendarEventLine,
  RiCoinsLine,
  RiFlagLine,
  RiHandCoinLine,
  RiPercentLine,
  RiReceiptLine,
  RiSafe2Line,
} from '@remixicon/react'
import { Link } from 'react-router'
import { dias, fmt, t } from '@/shared/i18n'
import { formatFecha, formatPesos, formatPorcentaje, formatTasaEA } from '@/shared/lib/format'
import { ButtonLink, ProgressBar, StatTile } from '@/shared/ui'
import { usePortfolio } from '../../hooks/portfolioContext'

/** Cifra principal del dashboard: capital invertido (una sola por vista). */
export function HeroWidget() {
  const { resumen } = usePortfolio()
  return (
    <StatTile
      hero
      icon={RiSafe2Line}
      label={t.dashboard.hero.label}
      value={formatPesos(resumen.capitalInvertido)}
      sub={
        <>
          {fmt(t.dashboard.hero.value, { valor: formatPesos(resumen.valorActual) })}
          {' · '}
          {resumen.cantidadActivas === 1
            ? t.dashboard.hero.oneActive
            : fmt(t.dashboard.hero.active, { n: resumen.cantidadActivas })}
        </>
      }
    />
  )
}

export function AccruedWidget() {
  const { resumen } = usePortfolio()
  return (
    <StatTile
      icon={RiCoinsLine}
      label={t.dashboard.kpi.accrued}
      value={formatPesos(resumen.devengado.neto)}
      sub={t.dashboard.kpi.accruedSub}
    />
  )
}

export function ProjectedWidget() {
  const { resumen } = usePortfolio()
  return (
    <StatTile
      icon={RiHandCoinLine}
      label={t.dashboard.kpi.projected}
      value={formatPesos(resumen.proyectado.neto)}
      sub={t.dashboard.kpi.projectedSub}
    />
  )
}

export function WithholdingWidget() {
  const { resumen } = usePortfolio()
  return (
    <StatTile
      icon={RiReceiptLine}
      label={t.dashboard.kpi.withholding}
      value={formatPesos(resumen.proyectado.retencion)}
      sub={fmt(t.dashboard.kpi.withholdingSub, { bruto: formatPesos(resumen.proyectado.bruto) })}
    />
  )
}

export function RateWidget() {
  const { resumen } = usePortfolio()
  const tasa = resumen.tasaPromedioPonderada
  const real = resumen.tasaRealPromedio
  const negativa = real !== null && real < 0

  return (
    <StatTile
      icon={RiPercentLine}
      label={t.dashboard.kpi.rate}
      value={tasa === null ? t.units.empty : formatTasaEA(tasa)}
      sub={
        real === null ? (
          t.dashboard.kpi.noRate
        ) : negativa ? (
          <span className="inline-flex items-center gap-1 font-semibold text-risk">
            <RiArrowDownLine size={14} aria-hidden="true" />
            {fmt(t.dashboard.kpi.realNegative, { tasa: formatPorcentaje(real) })}
          </span>
        ) : (
          fmt(t.dashboard.kpi.realRate, { tasa: formatPorcentaje(real) })
        )
      }
    />
  )
}

export function NextMaturityWidget() {
  const { proximo } = usePortfolio()
  if (!proximo) {
    return (
      <StatTile
        icon={RiCalendarEventLine}
        label={t.dashboard.kpi.nextMaturity}
        value={t.units.empty}
        sub={t.dashboard.kpi.noMaturity}
      />
    )
  }
  const d = proximo.diasRestantes
  const cuando = d === 0 ? t.cdt.list.maturesToday : fmt(t.cdt.list.maturesIn, { dias: dias(d) })

  return (
    <StatTile
      icon={RiCalendarEventLine}
      label={t.dashboard.kpi.nextMaturity}
      value={
        <Link to={proximo.path} className="hover:underline">
          {formatFecha(proximo.posicion.fechaVencimiento ?? '')}
        </Link>
      }
      sub={
        <>
          <span className="font-medium text-fg">{cuando}</span>
          {' · '}
          {fmt(t.dashboard.kpi.nextMaturitySub, {
            banco: proximo.institucion.nombre ?? t.cdt.list.unknownBank,
            monto: formatPesos(proximo.posicion.capital),
          })}
        </>
      }
    />
  )
}

export function GoalWidget() {
  const { resumen } = usePortfolio()
  const { meta } = resumen

  if (meta.meta <= 0) {
    return (
      <StatTile
        icon={RiFlagLine}
        label={t.dashboard.kpi.goal}
        value={t.units.empty}
        sub={t.dashboard.kpi.goalEmpty}
      >
        <ButtonLink to="/ajustes" variant="secondary">
          {t.dashboard.kpi.goalEmptyAction}
        </ButtonLink>
      </StatTile>
    )
  }

  return (
    <StatTile
      icon={RiFlagLine}
      label={t.dashboard.kpi.goal}
      value={formatPorcentaje(meta.progreso, { decimales: 0 })}
      sub={
        meta.faltante === 0
          ? t.dashboard.kpi.goalReached
          : fmt(t.dashboard.kpi.goalRemaining, { monto: formatPesos(meta.faltante) })
      }
    >
      <ProgressBar
        value={meta.progreso}
        label={t.dashboard.kpi.goal}
        valueText={fmt(t.dashboard.kpi.goalPercent, {
          p: formatPorcentaje(meta.progreso, { decimales: 0 }),
          meta: formatPesos(meta.meta),
        })}
      />
      <p className="mt-1.5 text-xs text-fg-muted">
        {fmt(t.dashboard.kpi.goalPercent, {
          p: formatPesos(meta.actual),
          meta: formatPesos(meta.meta),
        })}
      </p>
    </StatTile>
  )
}
