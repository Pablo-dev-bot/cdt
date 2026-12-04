import { RiCheckLine, RiTimeLine } from '@remixicon/react'
import { Link } from 'react-router'
import { dias, fmt, t } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { formatFecha, formatPesos, formatTasaEA, formatTasaNmv } from '@/shared/lib/format'
import { Card, ProgressBar, StatRow } from '@/shared/ui'
import type { CdtDetail } from '../hooks/useCdtDetail'
import { BankDot } from './BankDot'
import { CdtStatusBadge } from './CdtStatusBadge'
import { MaturityText } from './MaturityText'

function SectionTitle({ children }: { children: string }) {
  return <h2 className="mb-2 font-semibold">{children}</h2>
}

/** Vista de detalle de un CDT (sin acciones): progreso, intereses, datos, pagos e historial. */
export function CdtDetailView({ detail }: { detail: CdtDetail }) {
  const { cdt, bank, estado, devengado, rendimiento } = detail
  const vigente = estado === 'activo' || estado === 'vencido'

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 font-medium">
            <BankDot color={bank?.color} />
            {bank?.nombre ?? t.cdt.list.unknownBank}
          </p>
          <CdtStatusBadge estado={estado} />
        </div>
        <p className="tabular mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          {formatPesos(cdt.montoInvertido)}
        </p>
        <p className="tabular mt-1 text-sm text-fg-muted">
          {formatTasaEA(cdt.tasaEA)} · {formatTasaNmv(detail.nmv)}
        </p>
        {vigente && (
          <div className="mt-4 space-y-2">
            <ProgressBar
              value={devengado.progreso}
              label={t.cdt.detail.progress}
              valueText={fmt(t.cdt.detail.progressLabel, {
                actual: devengado.diasTranscurridos,
                total: devengado.diasTotales,
              })}
            />
            <div className="flex flex-wrap justify-between gap-2 text-xs">
              <span className="text-fg-muted">
                {fmt(t.cdt.detail.progressLabel, {
                  actual: devengado.diasTranscurridos,
                  total: devengado.diasTotales,
                })}
              </span>
              <MaturityText diasParaVencimiento={detail.diasParaVencimiento} estado={estado} />
            </div>
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle>{t.cdt.detail.accrued}</SectionTitle>
        <dl className="divide-y divide-border">
          <StatRow label={t.cdt.preview.gross} value={formatPesos(devengado.bruto)} />
          <StatRow
            label={t.cdt.preview.withholding}
            value={`-${formatPesos(devengado.retencion)}`}
          />
          <StatRow
            label={t.cdt.preview.net}
            value={`+${formatPesos(devengado.neto)}`}
            tone="gain"
            emphasis
          />
        </dl>
        {devengado.pagado.neto > 0 && (
          <p className="mt-2 text-xs text-fg-muted">
            {fmt(t.cdt.detail.accruedPaid, { monto: formatPesos(devengado.pagado.neto) })}
          </p>
        )}
      </Card>

      <Card>
        <SectionTitle>{t.cdt.detail.atMaturity}</SectionTitle>
        <dl className="divide-y divide-border">
          <StatRow label={t.cdt.preview.gross} value={formatPesos(rendimiento.bruto)} />
          <StatRow
            label={t.cdt.preview.withholding}
            value={`-${formatPesos(rendimiento.retencion)}`}
          />
          <StatRow
            label={t.cdt.preview.net}
            value={`+${formatPesos(rendimiento.neto)}`}
            tone="gain"
            emphasis
          />
          <StatRow
            label={t.cdt.preview.total}
            value={formatPesos(cdt.montoInvertido + rendimiento.neto)}
          />
        </dl>
      </Card>

      <Card>
        <SectionTitle>{t.cdt.detail.data}</SectionTitle>
        <dl className="divide-y divide-border">
          <StatRow label={t.cdt.detail.term} value={dias(cdt.plazoDias)} />
          <StatRow label={t.cdt.fields.openingDate} value={formatFecha(cdt.fechaApertura)} />
          <StatRow label={t.cdt.fields.maturityDate} value={formatFecha(cdt.fechaVencimiento)} />
          <StatRow label={t.cdt.fields.payment} value={t.cdt.periodicidad[cdt.periodicidadPago]} />
          <StatRow
            label={t.cdt.fields.dayBase}
            value={t.cdt.base[cdt.baseDias === 365 ? '365' : '360']}
          />
          <StatRow
            label={t.cdt.fields.autoRenew}
            value={cdt.renovacionAutomatica ? t.common.yes : t.common.no}
          />
        </dl>
        {cdt.notas && (
          <p className="mt-3 rounded-xl bg-surface-muted p-3 text-sm whitespace-pre-line">
            {cdt.notas}
          </p>
        )}
      </Card>

      <Card>
        <SectionTitle>{t.cdt.detail.history}</SectionTitle>
        {detail.historial.length <= 1 ? (
          <p className="text-sm text-fg-muted">{t.cdt.detail.historyEmpty}</p>
        ) : (
          <ol className="ml-2 space-y-3 border-l border-border pl-4">
            {detail.historial.map((h) => {
              const actual = h.id === cdt.id
              return (
                <li key={h.id} className="relative">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute top-1.5 -left-[1.3rem] size-2.5 rounded-full',
                      actual ? 'bg-brand' : 'bg-border',
                    )}
                  />
                  {actual ? (
                    <p className="text-sm font-semibold" aria-current="page">
                      {t.cdt.detail.historyCurrent}: {formatPesos(h.montoInvertido)}
                    </p>
                  ) : (
                    <Link to={`/cdts/${h.id}`} className="text-sm font-medium text-brand underline">
                      {formatPesos(h.montoInvertido)}
                    </Link>
                  )}
                  <p className="text-xs text-fg-muted">
                    {formatFecha(h.fechaApertura)} → {formatFecha(h.fechaVencimiento)} ·{' '}
                    {formatTasaEA(h.tasaEA)}
                  </p>
                </li>
              )
            })}
          </ol>
        )}
      </Card>

      {detail.pagos.length > 1 && (
        <Card className="lg:col-span-2">
          <SectionTitle>{t.cdt.detail.schedule}</SectionTitle>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-fg-muted">
                  <th scope="col" className="py-2 font-medium">
                    #
                  </th>
                  <th scope="col" className="py-2 font-medium">
                    {t.cdt.detail.scheduleDate}
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    {t.cdt.detail.scheduleNet}
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    {t.cdt.fields.status}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {detail.pagos.map((p) => (
                  <tr key={p.numero}>
                    <td className="tabular py-2">{p.numero}</td>
                    <td className="py-2">{formatFecha(p.fechaPago)}</td>
                    <td className="tabular py-2 text-right">{formatPesos(p.neto)}</td>
                    <td className="py-2 text-right">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 text-xs',
                          p.pagado ? 'text-gain' : 'text-fg-muted',
                        )}
                      >
                        {p.pagado ? (
                          <RiCheckLine size={14} aria-hidden="true" />
                        ) : (
                          <RiTimeLine size={14} aria-hidden="true" />
                        )}
                        {p.pagado ? t.cdt.detail.schedulePaid : t.cdt.detail.schedulePending}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
