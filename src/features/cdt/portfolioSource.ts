import { cdtInvestmentType } from '@/domain/investments'
import type { PortfolioSource } from '@/shared/investments'
import { cdtStore } from './store/cdtStore'

/**
 * Fuente de portafolio de los CDT: expone el store como posiciones comunes.
 * `getState` devuelve el estado del store (misma referencia mientras no cambie).
 */
export const cdtPortfolioSource: PortfolioSource = {
  id: cdtInvestmentType.id,
  label: cdtInvestmentType.nombre,
  load: () => cdtStore.getState().load(),
  reload: () => cdtStore.getState().load({ force: true }),
  subscribe: (listener) => cdtStore.subscribe(listener),
  getState: () => cdtStore.getState(),
  getPosiciones: (hoy) =>
    cdtStore.getState().items.map((cdt) => cdtInvestmentType.resumir(cdt, hoy)),
  detailPath: (id) => `/cdts/${encodeURIComponent(id)}`,
}
