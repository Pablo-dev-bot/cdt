import { RiAlarmWarningLine, RiCalendarCheckLine } from '@remixicon/react'
import { dias, fmt, t } from '@/shared/i18n'
import { formatFecha, formatPesos, formatTasaEA } from '@/shared/lib/format'
import { Badge, Card, Menu, type MenuItem } from '@/shared/ui'
import type { BankListItem } from '../hooks/useBankList'

export function BankCard({ item, actions }: { item: BankListItem; actions: MenuItem[] }) {
  const { bank } = item
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="size-10 shrink-0 rounded-xl border border-border"
            style={{ backgroundColor: bank.color }}
          />
          <div className="min-w-0">
            <h2 className="truncate font-semibold">{bank.nombre}</h2>
            <p className="text-xs text-fg-muted">
              {item.cantidadCdts > 0
                ? fmt(t.bank.list.cdtCount, { n: item.cantidadCdts })
                : t.bank.list.noCdts}
            </p>
          </div>
        </div>
        <Menu label={fmt(t.common.moreActions, { nombre: bank.nombre })} items={actions} />
      </div>

      <p className="tabular text-2xl font-bold tracking-tight">{formatTasaEA(bank.tasaEA)}</p>

      {item.tasaDesactualizada ? (
        <Badge tone="warn" icon={RiAlarmWarningLine} className="self-start">
          {fmt(t.bank.list.stale, { dias: dias(item.diasDesdeActualizacion) })}
        </Badge>
      ) : (
        <p className="flex items-center gap-1 text-xs text-fg-muted">
          <RiCalendarCheckLine size={14} aria-hidden="true" />
          {fmt(t.bank.list.updatedAt, { fecha: formatFecha(bank.fechaActualizacionTasa) })}
        </p>
      )}

      <p className="text-xs text-fg-muted">
        {fmt(t.bank.list.minimum, { monto: formatPesos(bank.montoMinimo) })}
        {bank.plazosDisponibles.length > 0 && (
          <>
            {' · '}
            {fmt(t.bank.list.terms, { plazos: bank.plazosDisponibles.join(', ') })}
          </>
        )}
      </p>
    </Card>
  )
}
