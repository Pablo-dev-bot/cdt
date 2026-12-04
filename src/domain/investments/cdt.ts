import {
  BASE_DIAS_DEFECTO,
  calcularDevengadoCdt,
  calcularRendimientoCdt,
  diasPorPeriodo,
  esIsoDateValida,
  PLAZO_MAXIMO_DIAS,
  type BaseDias,
  type Cdt,
  type CdtDraft,
  type EstadoCdt,
  type Periodicidad,
} from '../finance'
import type { InvestmentType, ValidationIssue } from './types'

export const PERIODICIDADES: readonly Periodicidad[] = [
  'mensual',
  'trimestral',
  'semestral',
  'al_vencimiento',
]
export const ESTADOS_CDT: readonly EstadoCdt[] = ['activo', 'vencido', 'renovado', 'cancelado']
export const BASES_DIAS: readonly BaseDias[] = [360, 365]

/** Tasa E.A. máxima admitida (100 %): por encima casi seguro es un error de digitación. */
export const TASA_MAXIMA = 1

export type CdtCampo = keyof CdtDraft
export type CdtCodigoError =
  | 'requerido'
  | 'monto_invalido'
  | 'tasa_fuera_de_rango'
  | 'plazo_invalido'
  | 'fecha_invalida'
  | 'periodicidad_invalida'
  | 'periodicidad_mayor_que_plazo'
  | 'base_invalida'
  | 'estado_invalido'

export type CdtIssue = ValidationIssue<CdtCampo, CdtCodigoError>

/**
 * Valida las reglas de negocio de un CDT y devuelve todos los problemas.
 * @example validarCdt({ ...draft, montoInvertido: 0 }) // [{ campo: 'montoInvertido', codigo: 'monto_invalido' }]
 */
export function validarCdt(draft: CdtDraft): CdtIssue[] {
  const errores: CdtIssue[] = []
  const add = (campo: CdtCampo, codigo: CdtCodigoError) => errores.push({ campo, codigo })

  if (draft.bankId.trim() === '') add('bankId', 'requerido')
  if (!Number.isSafeInteger(draft.montoInvertido) || draft.montoInvertido <= 0) {
    add('montoInvertido', 'monto_invalido')
  }
  if (!Number.isFinite(draft.tasaEA) || draft.tasaEA <= 0 || draft.tasaEA > TASA_MAXIMA) {
    add('tasaEA', 'tasa_fuera_de_rango')
  }
  const plazoValido =
    Number.isInteger(draft.plazoDias) && draft.plazoDias > 0 && draft.plazoDias <= PLAZO_MAXIMO_DIAS
  if (!plazoValido) add('plazoDias', 'plazo_invalido')
  if (!esIsoDateValida(draft.fechaApertura)) add('fechaApertura', 'fecha_invalida')
  if (!PERIODICIDADES.includes(draft.periodicidadPago)) {
    add('periodicidadPago', 'periodicidad_invalida')
  } else if (
    plazoValido &&
    diasPorPeriodo(draft.periodicidadPago, draft.plazoDias) > draft.plazoDias
  ) {
    add('periodicidadPago', 'periodicidad_mayor_que_plazo')
  }
  if (!BASES_DIAS.includes(draft.baseDias)) add('baseDias', 'base_invalida')
  if (draft.estado !== undefined && !ESTADOS_CDT.includes(draft.estado)) {
    add('estado', 'estado_invalido')
  }
  return errores
}

/** Valores por defecto para un CDT nuevo. */
export const CDT_DEFAULTS = {
  baseDias: BASE_DIAS_DEFECTO,
  periodicidadPago: 'al_vencimiento',
  renovacionAutomatica: false,
} as const satisfies Partial<CdtDraft>

/** Implementación del contrato InvestmentType para CDT. */
export const cdtInvestmentType: InvestmentType<Cdt, CdtDraft> = {
  id: 'cdt',
  nombre: 'CDT',
  calcularRendimiento: (cdt) => calcularRendimientoCdt(cdt),
  calcularDevengado: (cdt, fecha) => {
    const { bruto, retencion, neto } = calcularDevengadoCdt(cdt, fecha)
    return { bruto, retencion, neto }
  },
  validar: (draft) => {
    const errores = validarCdt(draft)
    if (errores.length > 0) return { ok: false, errores }
    const notas = draft.notas?.trim()
    return { ok: true, valor: { ...draft, notas: notas === '' ? undefined : notas } }
  },
  resumir: (cdt, hoy) => ({
    id: cdt.id,
    tipo: 'cdt',
    institucionId: cdt.bankId,
    capital: cdt.montoInvertido,
    tasaEA: cdt.tasaEA,
    fechaInicio: cdt.fechaApertura,
    fechaVencimiento: cdt.fechaVencimiento,
    activo: cdt.estado === 'activo',
    rendimiento: calcularRendimientoCdt(cdt),
    devengado: cdtInvestmentType.calcularDevengado(cdt, hoy),
  }),
}
