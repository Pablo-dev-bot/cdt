import {
  RiAddLine,
  RiAlarmWarningLine,
  RiBankLine,
  RiInformationLine,
  RiTrophyLine,
} from '@remixicon/react'
import { useState } from 'react'
import type { OpcionComparada, Periodicidad } from '@/domain/finance'
import { PERIODICIDADES } from '@/domain/investments'
import { useChartTheme } from '@/shared/hooks/useChartTheme'
import { errorMessage, fmt, t } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { formatPesos, formatPorcentaje, formatTasaEA, formatTasaNmv } from '@/shared/lib/format'
import {
  Badge,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  Field,
  ListSkeleton,
  MoneyInput,
  Select,
  TextInput,
} from '@/shared/ui'
import { useBankComparison, type CompareInput } from '../hooks/useBankComparison'

interface BankComparisonProps {
  initial: CompareInput
}

/** Compara el mismo CDT (monto, plazo, pago, base) en cada banco del catálogo. */
export function BankComparison({ initial }: BankComparisonProps) {
  const [input, setInput] = useState<CompareInput>(initial)
  const result = useBankComparison(input)
  const c = t.simulator.compare
  const set = (patch: Partial<CompareInput>) => {
    setInput((prev) => ({ ...prev, ...patch }))
  }

  if (result.status === 'error') {
    return <ErrorState message={errorMessage(result.error)} onRetry={result.reload} />
  }
  if (result.status !== 'ready') return <ListSkeleton rows={2} />
  if (!result.hasBanks) {
    return (
      <EmptyState
        icon={RiBankLine}
        title={c.noBanks}
        action={<ButtonLink to="/bancos/nuevo">{t.bank.list.add}</ButtonLink>}
      />
    )
  }

  const best = result.opciones?.[0]?.rendimiento.neto ?? 0

  return (
    <div className="grid gap-4 lg:grid-cols-[20rem_1fr] lg:items-start">
      <Card className="grid gap-4 lg:sticky lg:top-8">
        <div>
          <h2 className="font-semibold">{c.title}</h2>
          <p className="mt-0.5 text-sm text-fg-muted">{c.description}</p>
        </div>
        <Field label={c.amount}>
          {(a11y) => (
            <MoneyInput
              {...a11y}
              value={input.monto}
              onChange={(monto) => {
                set({ monto })
              }}
              className="text-lg font-semibold"
            />
          )}
        </Field>
        <Field label={c.term}>
          {(a11y) => (
            <TextInput
              {...a11y}
              inputMode="numeric"
              autoComplete="off"
              value={input.plazoDias}
              onChange={(e) => {
                set({ plazoDias: e.target.value })
              }}
            />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.cdt.fields.payment}>
            {(a11y) => (
              <Select
                {...a11y}
                value={input.periodicidadPago}
                onChange={(e) => {
                  const p = PERIODICIDADES.find((x) => x === e.target.value)
                  if (p) set({ periodicidadPago: p })
                }}
              >
                {PERIODICIDADES.map((p: Periodicidad) => (
                  <option key={p} value={p}>
                    {t.cdt.periodicidad[p]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t.cdt.fields.dayBase}>
            {(a11y) => (
              <Select
                {...a11y}
                value={input.baseDias}
                onChange={(e) => {
                  set({ baseDias: e.target.value === '365' ? '365' : '360' })
                }}
              >
                <option value="360">{t.cdt.base['360']}</option>
                <option value="365">{t.cdt.base['365']}</option>
              </Select>
            )}
          </Field>
        </div>
      </Card>

      <section aria-labelledby="comparacion-resultado" aria-live="polite">
        <h2 id="comparacion-resultado" className="sr-only">
          {c.ranking}
        </h2>
        {result.opciones === null || result.escenario === null ? (
          <Card role="alert" className="flex items-center gap-2 text-sm font-medium text-warn">
            <RiAlarmWarningLine size={18} aria-hidden="true" className="shrink-0" />
            {c.invalid}
          </Card>
        ) : (
          <>
            {result.algunaTasaDesactualizada && (
              <p className="mb-3 flex items-start gap-1.5 text-xs text-fg-muted">
                <RiInformationLine size={16} aria-hidden="true" className="shrink-0" />
                {c.staleNote}
              </p>
            )}
            <ol className="grid gap-3">
              {result.opciones.map((o, i) => (
                <li key={o.bankId} className="min-w-0">
                  <OptionCard
                    option={o}
                    position={i + 1}
                    maxNeto={best}
                    escenario={result.escenario}
                    periodicidad={input.periodicidadPago}
                    baseDias={input.baseDias}
                  />
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </div>
  )
}

interface OptionCardProps {
  option: OpcionComparada
  position: number
  maxNeto: number
  escenario: { monto: number; plazoDias: number } | null
  periodicidad: Periodicidad
  baseDias: '360' | '365'
}

function OptionCard({
  option: o,
  position,
  maxNeto,
  escenario,
  periodicidad,
  baseDias,
}: OptionCardProps) {
  const theme = useChartTheme()
  const c = t.simulator.compare
  const params = new URLSearchParams({
    banco: o.bankId,
    monto: String(escenario?.monto ?? ''),
    plazo: String(escenario?.plazoDias ?? ''),
    periodicidad,
    base: baseDias,
  })

  return (
    <Card className={cn(o.esMejor && 'border-gain')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold">
            <span className="tabular text-sm text-fg-muted">{position}.</span>
            <span
              aria-hidden="true"
              className="size-3 shrink-0 rounded-full border border-border"
              style={{ backgroundColor: o.color }}
            />
            <span className="truncate">{o.nombre}</span>
          </p>
          <p className="mt-0.5 text-sm text-fg-muted">
            {formatTasaEA(o.tasaEA)} · {formatTasaNmv(o.nmv)}
          </p>
        </div>
        <p className="text-right">
          <span className="block text-xl font-semibold text-gain">
            +{formatPesos(o.rendimiento.neto)}
          </span>
          <span className="text-xs text-fg-muted">{c.net}</span>
        </p>
      </div>

      {/* Barra: intereses netos frente al mayor (una sola serie, un color). */}
      <div aria-hidden="true" className="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted">
        <div
          className="h-full rounded-r-[4px]"
          style={{
            width: `${String(maxNeto > 0 ? (o.rendimiento.neto / maxNeto) * 100 : 0)}%`,
            backgroundColor: theme.series[0],
          }}
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {o.esMejor && (
          <Badge tone="gain" icon={RiTrophyLine}>
            {c.best}
          </Badge>
        )}
        {o.bajoMinimo && (
          <Badge tone="warn" icon={RiAlarmWarningLine}>
            {fmt(c.belowMinimum, { monto: formatPesos(o.montoMinimo) })}
          </Badge>
        )}
        {o.plazoNoOfrecido && (
          <Badge tone="neutral" icon={RiInformationLine}>
            {c.termNotOffered}
          </Badge>
        )}
      </div>

      <dl className="mt-3 grid gap-0.5 text-sm text-fg-muted">
        <div className="flex justify-between gap-2">
          <dt>{c.total}</dt>
          <dd className="tabular font-medium text-fg">{formatPesos(o.total)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>{t.cdt.preview.withholding}</dt>
          <dd className="tabular">-{formatPesos(o.rendimiento.retencion)}</dd>
        </div>
      </dl>
      <p className="mt-1 text-xs text-fg-muted">
        {fmt(c.netReturn, { tasa: formatPorcentaje(o.rentabilidadNeta) })}
        {o.numeroPagos > 1 && ` · ${fmt(c.payments, { n: o.numeroPagos })}`}
        {o.diferenciaVsMejor > 0 &&
          ` · ${fmt(c.lessThanBest, { monto: formatPesos(o.diferenciaVsMejor) })}`}
      </p>

      <ButtonLink
        to={`/cdts/nuevo?${params.toString()}`}
        variant={o.esMejor ? 'primary' : 'secondary'}
        className="mt-3 w-full sm:w-auto"
      >
        <RiAddLine size={18} aria-hidden="true" />
        {fmt(c.create, { banco: o.nombre })}
      </ButtonLink>
    </Card>
  )
}
