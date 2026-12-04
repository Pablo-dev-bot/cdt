import type { RemixiconComponentType } from '@remixicon/react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { Card } from './Card'

interface StatTileProps {
  label: string
  value: ReactNode
  /** Texto secundario bajo el valor. */
  sub?: ReactNode
  icon?: RemixiconComponentType
  /** Contenido extra (barra de progreso, enlace). */
  children?: ReactNode
  /** Cifra principal de la vista (una sola por pantalla), en tamaño grande. */
  hero?: boolean
  className?: string
}

/**
 * Indicador: etiqueta + cifra + detalle. Las cifras usan dígitos proporcionales
 * (no tabulares) porque son números aislados de gran tamaño.
 */
export function StatTile({
  label,
  value,
  sub,
  icon: Icon,
  children,
  hero = false,
  className,
}: StatTileProps) {
  return (
    <Card className={cn('flex h-full flex-col', className)}>
      <p className="flex items-center gap-1.5 text-sm font-medium text-fg-muted">
        {Icon && <Icon size={16} aria-hidden="true" />}
        {label}
      </p>
      <p
        className={cn(
          'mt-1 font-semibold tracking-tight break-words',
          // Héroe fluido: ≥ 48 px desde 480 px de ancho, sin partirse en celulares angostos.
          hero ? 'text-[clamp(1.75rem,10vw,3.75rem)] leading-tight' : 'text-xl sm:text-2xl',
        )}
      >
        {value}
      </p>
      {sub && <div className="mt-1 text-xs text-fg-muted sm:text-sm">{sub}</div>}
      {children && <div className="mt-auto pt-3">{children}</div>}
    </Card>
  )
}
