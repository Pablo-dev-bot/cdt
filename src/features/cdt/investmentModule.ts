import { lazy } from 'react'
import type { Cdt, CdtDraft } from '@/domain/finance'
import { cdtInvestmentType } from '@/domain/investments'
import type { InvestmentModule } from '@/shared/investments'

/**
 * Implementación visual del contrato de inversión para CDT (ADR 0002).
 * Los componentes se cargan bajo demanda para no inflar el paquete inicial.
 */
export const cdtInvestmentModule: InvestmentModule<Cdt, CdtDraft> = {
  type: cdtInvestmentType,
  label: cdtInvestmentType.nombre,
  FormComponent: lazy(() =>
    import('./components/CdtFormContainer').then((m) => ({ default: m.CdtFormContainer })),
  ),
  DetailComponent: lazy(() =>
    import('./components/CdtDetailContainer').then((m) => ({ default: m.CdtDetailContainer })),
  ),
}
