import { RiAlarmWarningLine, RiCalendarLine } from '@remixicon/react'
import { UMBRALES_ALERTA, type EstadoCdt } from '@/domain/finance'
import { dias, fmt, t } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'

interface MaturityTextProps {
  diasParaVencimiento: number
  estado: EstadoCdt
  className?: string
}

/** "Vence en 5 días" con énfasis ámbar (e ícono) si es pronto y sigue vigente. */
export function MaturityText({ diasParaVencimiento: d, estado, className }: MaturityTextProps) {
  const vigente = estado === 'activo' || estado === 'vencido'
  const pronto = vigente && d <= UMBRALES_ALERTA.diasVencimientoProximo
  const Icon = pronto ? RiAlarmWarningLine : RiCalendarLine
  const text =
    d > 0
      ? fmt(t.cdt.list.maturesIn, { dias: dias(d) })
      : d === 0
        ? t.cdt.list.maturesToday
        : fmt(t.cdt.list.maturedAgo, { dias: dias(d) })

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs',
        pronto ? 'font-semibold text-warn' : 'text-fg-muted',
        className,
      )}
    >
      <Icon size={14} aria-hidden="true" />
      {text}
    </span>
  )
}
