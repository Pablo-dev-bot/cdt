import type { Bank, Cdt, Settings } from '../../../domain/finance'
import { bankSchema, cdtSchema, settingsSchema } from '../../../shared/schemas'
import { StorageError } from '../errors'

/**
 * Filas de PostgreSQL (snake_case) compartidas por Supabase y Neon.
 * Las tasas se guardan en PORCENTAJE (numeric(7,4)); el dominio usa fracciones.
 */
export interface BankRow {
  user_id: string
  id: string
  nombre: string
  color: string
  tasa_ea: number | string
  fecha_actualizacion_tasa: string
  monto_minimo: number | string
  plazos_disponibles: number[]
  created_at: string
  updated_at: string
}

export interface CdtRow {
  user_id: string
  id: string
  bank_id: string
  monto_invertido: number | string
  tasa_ea: number | string
  plazo_dias: number
  fecha_apertura: string
  fecha_vencimiento: string
  periodicidad_pago: string
  base_dias: number
  estado: string
  renovacion_automatica: boolean
  renovado_desde: string | null
  notas: string | null
  created_at: string
  updated_at: string
}

export interface SettingsRow {
  user_id: string
  inflacion_anual: number | string
  aporte_mensual: number | string
  meta_ahorro: number | string
  updated_at: string
}

/** Lo que se escribe (sin user_id ni marcas de tiempo: los pone la base). */
export type BankWrite = Omit<BankRow, 'user_id' | 'created_at' | 'updated_at'> & {
  tasa_ea: number
  monto_minimo: number
}
export type CdtWrite = Omit<CdtRow, 'user_id' | 'created_at' | 'updated_at'> & {
  tasa_ea: number
  monto_invertido: number
}
export type SettingsWrite = Omit<SettingsRow, 'user_id' | 'updated_at'> & {
  inflacion_anual: number
  aporte_mensual: number
  meta_ahorro: number
}

/**
 * Porcentaje → fracción, sin ruido de coma flotante.
 * @example pctToRate(10.5) // 0.105
 */
export function pctToRate(pct: number | string): number {
  return Math.round(Number(pct) * 1e4) / 1e6
}

/**
 * Fracción → porcentaje con 4 decimales (precisión de numeric(7,4)).
 * @example rateToPct(0.105) // 10.5
 */
export function rateToPct(rate: number): number {
  return Math.round(rate * 1e6) / 1e4
}

function parseOrCorrupt<T>(
  schema: { safeParse: (v: unknown) => { success: true; data: T } | { success: false } },
  value: unknown,
  kind: string,
): T {
  const parsed = schema.safeParse(value)
  if (!parsed.success) {
    throw new StorageError('corrupt', `Fila de ${kind} con formato inesperado`)
  }
  return parsed.data
}

export function bankFromRow(row: BankRow): Bank {
  return parseOrCorrupt(
    bankSchema,
    {
      id: row.id,
      nombre: row.nombre,
      color: row.color,
      tasaEA: pctToRate(row.tasa_ea),
      fechaActualizacionTasa: row.fecha_actualizacion_tasa,
      montoMinimo: Number(row.monto_minimo),
      plazosDisponibles: row.plazos_disponibles,
    },
    'banco',
  )
}

export function bankToRow(bank: Bank): BankWrite {
  return {
    id: bank.id,
    nombre: bank.nombre,
    color: bank.color,
    tasa_ea: rateToPct(bank.tasaEA),
    fecha_actualizacion_tasa: bank.fechaActualizacionTasa,
    monto_minimo: bank.montoMinimo,
    plazos_disponibles: bank.plazosDisponibles,
  }
}

export function cdtFromRow(row: CdtRow): Cdt {
  return parseOrCorrupt(
    cdtSchema,
    {
      id: row.id,
      bankId: row.bank_id,
      montoInvertido: Number(row.monto_invertido),
      tasaEA: pctToRate(row.tasa_ea),
      plazoDias: row.plazo_dias,
      fechaApertura: row.fecha_apertura,
      fechaVencimiento: row.fecha_vencimiento,
      periodicidadPago: row.periodicidad_pago,
      baseDias: row.base_dias,
      estado: row.estado,
      renovacionAutomatica: row.renovacion_automatica,
      ...(row.renovado_desde ? { renovadoDesde: row.renovado_desde } : {}),
      ...(row.notas ? { notas: row.notas } : {}),
    },
    'CDT',
  )
}

export function cdtToRow(cdt: Cdt): CdtWrite {
  return {
    id: cdt.id,
    bank_id: cdt.bankId,
    monto_invertido: cdt.montoInvertido,
    tasa_ea: rateToPct(cdt.tasaEA),
    plazo_dias: cdt.plazoDias,
    fecha_apertura: cdt.fechaApertura,
    fecha_vencimiento: cdt.fechaVencimiento,
    periodicidad_pago: cdt.periodicidadPago,
    base_dias: cdt.baseDias,
    estado: cdt.estado,
    renovacion_automatica: cdt.renovacionAutomatica,
    renovado_desde: cdt.renovadoDesde ?? null,
    notas: cdt.notas ?? null,
  }
}

export function settingsFromRow(row: SettingsRow): Settings {
  return parseOrCorrupt(
    settingsSchema,
    {
      inflacionAnual: pctToRate(row.inflacion_anual),
      aporteMensual: Number(row.aporte_mensual),
      metaAhorro: Number(row.meta_ahorro),
    },
    'ajustes',
  )
}

export function settingsToRow(settings: Settings): SettingsWrite {
  return {
    inflacion_anual: rateToPct(settings.inflacionAnual),
    aporte_mensual: settings.aporteMensual,
    meta_ahorro: settings.metaAhorro,
  }
}

/** Error de PostgreSQL/PostgREST en su forma mínima común. */
export interface DbErrorLike {
  code?: string | undefined
  message: string
  details?: string | null | undefined
}

/**
 * Traduce un error de PostgreSQL/PostgREST a StorageError.
 * `overrides` permite dar un significado según la operación (p. ej. una
 * violación de llave foránea al borrar un banco es un conflicto).
 */
export function fromDbError(
  error: DbErrorLike,
  overrides: Partial<Record<string, StorageError>> = {},
): StorageError {
  const code = error.code ?? ''
  const specific = overrides[code]
  if (specific) return specific
  if (code === 'PGRST116') return new StorageError('not_found', error.message, { cause: error })
  // Tabla inexistente: la migración no se aplicó en este proyecto.
  if (code === 'PGRST205' || code === '42P01') {
    return new StorageError('not_configured', error.message, { cause: error })
  }
  if (code === '42501' || code === 'PGRST301' || code === 'PGRST302' || code === '401') {
    return new StorageError('unauthorized', error.message, { cause: error })
  }
  if (code === '23505' || code === '23001' || code === '23503') {
    return new StorageError('conflict', error.message, { cause: error })
  }
  if (code.startsWith('22') || code.startsWith('23')) {
    return new StorageError('invalid_data', error.message, {
      cause: error,
      details: error.details ? [error.details] : [],
    })
  }
  return new StorageError('unavailable', error.message, { cause: error })
}
