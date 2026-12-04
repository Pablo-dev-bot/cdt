import {
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiRefreshLine,
  RiTimeLine,
  type RemixiconComponentType,
} from '@remixicon/react'
import type { EstadoCdt } from '@/domain/finance'
import { t } from '@/shared/i18n'
import { Badge, type Tone } from '@/shared/ui'

const config: Record<EstadoCdt, { tone: Tone; icon: RemixiconComponentType }> = {
  activo: { tone: 'gain', icon: RiCheckboxCircleLine },
  vencido: { tone: 'warn', icon: RiTimeLine },
  renovado: { tone: 'brand', icon: RiRefreshLine },
  cancelado: { tone: 'neutral', icon: RiCloseCircleLine },
}

export function CdtStatusBadge({ estado }: { estado: EstadoCdt }) {
  const { tone, icon } = config[estado]
  return (
    <Badge tone={tone} icon={icon}>
      {t.cdt.estado[estado]}
    </Badge>
  )
}
