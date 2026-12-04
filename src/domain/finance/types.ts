/**
 * Tipos del dominio financiero. No dependen de React, del almacenamiento ni
 * de la UI: son la fuente de verdad que los esquemas Zod y las tablas replican.
 */

/** Pesos colombianos enteros (sin decimales). */
export type Pesos = number

/**
 * Tasa como fracción decimal: 0.1 = 10 %. Nunca en "puntos porcentuales".
 * La conversión a porcentaje ocurre solo al mostrar o al persistir.
 */
export type Rate = number

/** Fecha de calendario sin hora en formato ISO `yyyy-MM-dd`, interpretada en hora local. */
export type IsoDate = string

/** Base de días del año para la tasa periódica. */
export type BaseDias = 360 | 365

export type Periodicidad = 'mensual' | 'trimestral' | 'semestral' | 'al_vencimiento'

export type EstadoCdt = 'activo' | 'vencido' | 'renovado' | 'cancelado'

export interface Bank {
  id: string
  nombre: string
  /** Color de marca en hex, p. ej. "#da291c". */
  color: string
  tasaEA: Rate
  fechaActualizacionTasa: IsoDate
  montoMinimo: Pesos
  /** Plazos en días que ofrece el banco, p. ej. [90, 180, 360]. */
  plazosDisponibles: number[]
}

export interface Cdt {
  id: string
  bankId: string
  montoInvertido: Pesos
  tasaEA: Rate
  plazoDias: number
  fechaApertura: IsoDate
  /** Siempre derivada con `calcularVencimiento`; se guarda para consultar e indexar. */
  fechaVencimiento: IsoDate
  periodicidadPago: Periodicidad
  baseDias: BaseDias
  estado: EstadoCdt
  renovacionAutomatica: boolean
  /** Id del CDT que se renovó para crear este. */
  renovadoDesde?: string
  notas?: string
}

/** Datos que el usuario ingresa; id, vencimiento y estado se derivan. */
export type CdtDraft = Omit<Cdt, 'id' | 'fechaVencimiento' | 'estado'> & {
  estado?: EstadoCdt
}

export interface Settings {
  inflacionAnual: Rate
  aporteMensual: Pesos
  metaAhorro: Pesos
}

/** Desglose de intereses. Invariante: `bruto = retencion + neto`. */
export interface InterestBreakdown {
  bruto: Pesos
  retencion: Pesos
  neto: Pesos
}
