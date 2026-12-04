import { useBanks } from '@/features/banks'
import {
  accionesCdt,
  calcularDevengadoCdt,
  calcularRendimientoCdt,
  diasParaVencimiento,
  estadoEfectivo,
  filtrarCdts,
  hoyIso,
  type AccionesCdt,
  type Bank,
  type Cdt,
  type EstadoCdt,
  type FiltroCdt,
  type InterestBreakdown,
} from '@/domain/finance'
import { useCdts } from './useCdts'

/** Datos listos para pintar una tarjeta de CDT (sin cálculos en el componente). */
export interface CdtListItem {
  cdt: Cdt
  bank: Bank | undefined
  estado: EstadoCdt
  diasParaVencimiento: number
  progreso: number
  rendimiento: InterestBreakdown
  acciones: AccionesCdt
}

export function toListItem(cdt: Cdt, bank: Bank | undefined, hoy: string): CdtListItem {
  const estado = estadoEfectivo(cdt, hoy)
  return {
    cdt,
    bank,
    estado,
    diasParaVencimiento: diasParaVencimiento(cdt, hoy),
    progreso: calcularDevengadoCdt(cdt, hoy).progreso,
    rendimiento: calcularRendimientoCdt(cdt),
    acciones: accionesCdt({ estado }),
  }
}

/** Lista filtrada y ordenada de CDT con su banco y datos derivados. */
export function useCdtList(filtro: FiltroCdt) {
  const { cdts, status, error, reload } = useCdts()
  const banks = useBanks()
  const hoy = hoyIso()
  const bankById = new Map(banks.banks.map((b) => [b.id, b]))

  return {
    status: status === 'ready' && banks.status === 'ready' ? 'ready' : status,
    error: error ?? banks.error,
    reload: () => Promise.all([reload(), banks.reload()]),
    total: cdts.length,
    banks: banks.banks,
    items: filtrarCdts(cdts, filtro, hoy).map((c) => toListItem(c, bankById.get(c.bankId), hoy)),
  }
}
