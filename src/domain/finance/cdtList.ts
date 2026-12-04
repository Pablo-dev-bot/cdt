import { UMBRALES_ALERTA } from './constants'
import { estadoEfectivo } from './cdt'
import { diffDays } from './dates'
import type { Bank, Cdt, EstadoCdt, IsoDate } from './types'

export type OrdenCdt = 'vencimiento' | 'apertura' | 'monto' | 'tasa'

export const ORDENES_CDT: readonly OrdenCdt[] = ['vencimiento', 'apertura', 'monto', 'tasa']

export interface FiltroCdt {
  bankId?: string | undefined
  /** Se compara con el estado efectivo (un activo cuya fecha llegó cuenta como vencido). */
  estado?: EstadoCdt | undefined
  orden: OrdenCdt
}

const comparadores: Record<OrdenCdt, (a: Cdt, b: Cdt) => number> = {
  vencimiento: (a, b) => a.fechaVencimiento.localeCompare(b.fechaVencimiento),
  apertura: (a, b) => b.fechaApertura.localeCompare(a.fechaApertura),
  monto: (a, b) => b.montoInvertido - a.montoInvertido,
  tasa: (a, b) => b.tasaEA - a.tasaEA,
}

/**
 * Filtra por banco y estado efectivo y ordena. No modifica la lista original.
 * Desempate estable por id.
 * @example filtrarCdts(cdts, { estado: 'activo', orden: 'vencimiento' }, '2026-12-04')
 */
export function filtrarCdts(cdts: readonly Cdt[], filtro: FiltroCdt, hoy: IsoDate): Cdt[] {
  const comparar = comparadores[filtro.orden]
  return cdts
    .filter(
      (c) =>
        (filtro.bankId === undefined || c.bankId === filtro.bankId) &&
        (filtro.estado === undefined || estadoEfectivo(c, hoy) === filtro.estado),
    )
    .sort((a, b) => comparar(a, b) || a.id.localeCompare(b.id))
}

export interface AccionesCdt {
  renovar: boolean
  cancelar: boolean
  /** El monto solo se edita para corregir errores y nunca en un CDT ya renovado. */
  editarMonto: boolean
}

/**
 * Qué acciones admite un CDT según su estado.
 * @example accionesCdt({ estado: 'renovado' }) // { renovar: false, cancelar: false, editarMonto: false }
 */
export function accionesCdt(cdt: Pick<Cdt, 'estado'>): AccionesCdt {
  return {
    renovar: cdt.estado === 'activo' || cdt.estado === 'vencido',
    cancelar: cdt.estado === 'activo',
    editarMonto: cdt.estado !== 'renovado',
  }
}

/**
 * Días desde la última actualización de la tasa de un banco y si supera el umbral (30 días).
 * @example estadoTasaBanco({ fechaActualizacionTasa: '2026-10-01' }, '2026-12-04') // { dias: 64, desactualizada: true }
 */
export function estadoTasaBanco(
  bank: Pick<Bank, 'fechaActualizacionTasa'>,
  hoy: IsoDate,
): { dias: number; desactualizada: boolean } {
  const dias = diffDays(bank.fechaActualizacionTasa, hoy)
  return { dias, desactualizada: dias > UMBRALES_ALERTA.diasTasaDesactualizada }
}

/**
 * Cantidad de CDT por banco (todos los estados).
 * @example contarCdtsPorBanco(cdts) // Map { 'b1' => 2 }
 */
export function contarCdtsPorBanco(cdts: readonly Cdt[]): Map<string, number> {
  const conteo = new Map<string, number>()
  for (const c of cdts) conteo.set(c.bankId, (conteo.get(c.bankId) ?? 0) + 1)
  return conteo
}
