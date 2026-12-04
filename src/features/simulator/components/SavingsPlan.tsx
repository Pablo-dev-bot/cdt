import {
  RiAlarmWarningLine,
  RiCheckboxCircleLine,
  RiFlagLine,
  RiInformationLine,
} from '@remixicon/react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ProjectionChart } from '@/shared/charts'
import { fmt, t } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { formatMes, formatPesos, formatPorcentaje } from '@/shared/lib/format'
import { Card, Field, MoneyInput, PercentInput, StatTile, TextInput } from '@/shared/ui'
import { calcularPlan, MAX_ANIOS_PLAN, type PlanInput } from '../hooks/useSavingsPlan'
import { duracion } from '../lib/duracion'

interface SavingsPlanProps {
  initial: PlanInput
  /** Meta de ahorro de Ajustes (0 = sin meta). */
  meta: number
}

/** Plan de ahorro mensual: aportes + reinversión de intereses netos, con gráfica. */
export function SavingsPlan({ initial, meta }: SavingsPlanProps) {
  const [input, setInput] = useState<PlanInput>(initial)
  const plan = calcularPlan(input, meta)
  const p = t.simulator.plan
  const set = (patch: Partial<PlanInput>) => {
    setInput((prev) => ({ ...prev, ...patch }))
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[20rem_1fr] lg:items-start">
      <Card className="grid gap-4 lg:sticky lg:top-8">
        <div>
          <h2 className="font-semibold">{p.title}</h2>
          <p className="mt-0.5 text-sm text-fg-muted">{p.description}</p>
        </div>
        <Field label={p.initial} hint={p.initialHint}>
          {(a11y) => (
            <MoneyInput
              {...a11y}
              value={input.capitalInicial}
              onChange={(capitalInicial) => {
                set({ capitalInicial })
              }}
            />
          )}
        </Field>
        <Field label={p.contribution}>
          {(a11y) => (
            <MoneyInput
              {...a11y}
              value={input.aporteMensual}
              onChange={(aporteMensual) => {
                set({ aporteMensual })
              }}
            />
          )}
        </Field>
        <Field label={p.rate} hint={p.rateHint}>
          {(a11y) => (
            <PercentInput
              {...a11y}
              value={input.tasa}
              onChange={(e) => {
                set({ tasa: e.target.value })
              }}
            />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={p.horizon}>
            {(a11y) => (
              <TextInput
                {...a11y}
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_ANIOS_PLAN}
                value={input.anios}
                onChange={(e) => {
                  set({ anios: e.target.value })
                }}
              />
            )}
          </Field>
          <Field label={p.inflation}>
            {(a11y) => (
              <PercentInput
                {...a11y}
                value={input.inflacion}
                onChange={(e) => {
                  set({ inflacion: e.target.value })
                }}
              />
            )}
          </Field>
        </div>
      </Card>

      <section aria-labelledby="plan-resultado" className="min-w-0 space-y-4">
        <h2 id="plan-resultado" className="sr-only">
          {p.results}
        </h2>
        {!plan ? (
          <Card role="alert" className="flex items-center gap-2 text-sm font-medium text-warn">
            <RiAlarmWarningLine size={18} aria-hidden="true" className="shrink-0" />
            {p.invalid}
          </Card>
        ) : (
          <>
            <div aria-live="polite" className="grid grid-cols-2 gap-3 xl:grid-cols-3">
              <StatTile
                className="col-span-2 xl:col-span-1"
                label={p.finalBalance}
                value={formatPesos(plan.final.saldo)}
                sub={fmt(p.finalBalanceSub, { anios: duracion(plan.meses) })}
              />
              <StatTile label={p.contributed} value={formatPesos(plan.final.aportado)} />
              <StatTile label={p.interest} value={formatPesos(plan.final.interesesNetos)} />
              <StatTile label={p.withholding} value={formatPesos(plan.final.retencion)} />
              <StatTile
                label={p.real}
                value={formatPesos(plan.final.saldoReal)}
                sub={fmt(p.realSub, { inflacion: formatPorcentaje(plan.inflacion) })}
              />
            </div>

            <GoalMessage
              meta={meta}
              mesMeta={plan.mesMeta}
              fechaMeta={plan.fechaMeta}
              anios={duracion(plan.meses)}
            />

            <ProjectionChart
              title={p.chartTitle}
              serie={plan.proyeccion.serie}
              {...(meta > 0 ? { meta } : {})}
            />
          </>
        )}
      </section>
    </div>
  )
}

function GoalMessage({
  meta,
  mesMeta,
  fechaMeta,
  anios,
}: {
  meta: number
  mesMeta: number | null
  fechaMeta: string | null
  anios: string
}) {
  const p = t.simulator.plan
  if (meta <= 0) {
    return (
      <p className="flex items-start gap-2 text-sm text-fg-muted">
        <RiFlagLine size={18} aria-hidden="true" className="shrink-0" />
        <Link to="/ajustes" className="underline">
          {p.goalNone}
        </Link>
      </p>
    )
  }
  const reached = mesMeta !== null && fechaMeta !== null
  const Icon = reached ? RiCheckboxCircleLine : RiInformationLine
  return (
    <p
      className={cn(
        'flex items-start gap-2 rounded-xl p-3 text-sm font-medium',
        reached ? 'bg-gain/10 text-gain' : 'bg-warn/10 text-warn',
      )}
    >
      <Icon size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
      {reached
        ? fmt(p.goalReached, {
            meta: formatPesos(meta),
            tiempo: duracion(mesMeta),
            fecha: formatMes(fechaMeta),
          })
        : fmt(p.goalNotReached, { meta: formatPesos(meta), anios })}
    </p>
  )
}
