import { Link } from 'react-router'
import { fmt, t } from '@/shared/i18n'
import { formatFecha, formatPesos, formatTasaEA } from '@/shared/lib/format'
import { Card, Menu, ProgressBar, type MenuItem } from '@/shared/ui'
import type { CdtListItem } from '../hooks/useCdtList'
import { BankDot } from './BankDot'
import { CdtStatusBadge } from './CdtStatusBadge'
import { MaturityText } from './MaturityText'

interface CdtCardProps {
  item: CdtListItem
  actions: MenuItem[]
}

/** Tarjeta de CDT: toda la tarjeta enlaza al detalle; el menú queda por encima. */
export function CdtCard({ item, actions }: CdtCardProps) {
  const { cdt, bank, estado } = item
  const bankName = bank?.nombre ?? t.cdt.list.unknownBank

  return (
    <Card className="relative transition hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="flex min-w-0 items-center gap-2 font-semibold">
            <BankDot color={bank?.color} />
            <Link
              to={`/cdts/${cdt.id}`}
              className="truncate after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-brand"
            >
              {bankName}
            </Link>
          </h2>
          <p className="tabular mt-1 text-2xl font-bold tracking-tight">
            {formatPesos(cdt.montoInvertido)}
          </p>
        </div>
        <div className="relative z-10 -mt-2 -mr-2 shrink-0">
          <Menu label={fmt(t.common.moreActions, { nombre: bankName })} items={actions} />
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-fg-muted">
        <CdtStatusBadge estado={estado} />
        <span className="tabular font-medium text-fg">{formatTasaEA(cdt.tasaEA)}</span>
        <span>{formatFecha(cdt.fechaVencimiento)}</span>
        <span className="tabular font-medium text-gain">+{formatPesos(item.rendimiento.neto)}</span>
      </div>

      {(estado === 'activo' || estado === 'vencido') && (
        <div className="mt-3 space-y-1.5">
          <ProgressBar value={item.progreso} label={t.cdt.detail.progress} />
          <MaturityText diasParaVencimiento={item.diasParaVencimiento} estado={estado} />
        </div>
      )}
    </Card>
  )
}
