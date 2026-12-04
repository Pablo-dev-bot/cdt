import type { Cdt } from '@/domain/finance'
import type { InvestmentDetailProps } from '@/shared/investments'
import { useCdtDetail } from '../hooks/useCdtDetail'
import { CdtDetailView } from './CdtDetailView'

/** `DetailComponent` del contrato de inversión. */
export function CdtDetailContainer({ posicion }: InvestmentDetailProps<Cdt>) {
  const { detail } = useCdtDetail(posicion.id)
  return detail ? <CdtDetailView detail={detail} /> : null
}
