import { useBanks } from '@/features/banks'
import {
  calcularDevengadoCdt,
  cronogramaPagos,
  diffDays,
  eaANominalMensual,
  historialRenovaciones,
  hoyIso,
  type Cdt,
  type Devengado,
  type PagoIntereses,
  type Rate,
} from '@/domain/finance'
import { toListItem, type CdtListItem } from './useCdtList'
import { useCdts } from './useCdts'

export interface CdtDetail extends CdtListItem {
  devengado: Devengado
  nmv: Rate
  pagos: (PagoIntereses & { pagado: boolean })[]
  historial: Cdt[]
}

/** Calcula todo lo que muestra el detalle de un CDT. */
export function buildCdtDetail(
  cdt: Cdt,
  todos: readonly Cdt[],
  bank: CdtListItem['bank'],
  hoy: string,
): CdtDetail {
  return {
    ...toListItem(cdt, bank, hoy),
    devengado: calcularDevengadoCdt(cdt, hoy),
    nmv: eaANominalMensual(cdt.tasaEA),
    pagos: cronogramaPagos(cdt).map((p) => ({ ...p, pagado: diffDays(p.fechaPago, hoy) >= 0 })),
    historial: historialRenovaciones(todos, cdt.id),
  }
}

/** Detalle de un CDT por id; `detail` es null si no existe. */
export function useCdtDetail(id: string) {
  const { cdts, status, error, reload } = useCdts()
  const banks = useBanks()
  const cdt = cdts.find((c) => c.id === id)
  const bank = cdt ? banks.banks.find((b) => b.id === cdt.bankId) : undefined

  return {
    status: status === 'ready' && banks.status === 'ready' ? 'ready' : status,
    error: error ?? banks.error,
    reload: () => Promise.all([reload(), banks.reload()]),
    detail: cdt ? buildCdtDetail(cdt, cdts, bank, hoyIso()) : null,
  }
}
