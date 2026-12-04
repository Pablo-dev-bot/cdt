import type { Periodicidad, Pesos, Rate, Settings } from './types'

/** Retención en la fuente sobre rendimientos financieros (Colombia): 4 % de los intereses. */
export const RETENCION_FUENTE: Rate = 0.04

/** Cobertura máxima del seguro de depósitos de Fogafín por persona y entidad. */
export const LIMITE_FOGAFIN: Pesos = 50_000_000

/** Días de cada periodo de pago. `al_vencimiento` usa el plazo completo. */
export const DIAS_POR_PERIODO: Record<Exclude<Periodicidad, 'al_vencimiento'>, number> = {
  mensual: 30,
  trimestral: 90,
  semestral: 180,
}

/** Base de días por defecto (convención más común en CDT colombianos). */
export const BASE_DIAS_DEFECTO = 360

/** Umbrales de las alertas del dashboard. */
export const UMBRALES_ALERTA = {
  /** Avisar si un CDT vence en esta cantidad de días o menos. */
  diasVencimientoProximo: 7,
  /** Avisar si la tasa de un banco no se actualiza hace más de estos días. */
  diasTasaDesactualizada: 30,
} as const

/** Plazo máximo admitido para un CDT (10 años). */
export const PLAZO_MAXIMO_DIAS = 3650

/**
 * Ajustes iniciales. La inflación es solo un punto de partida editable en
 * Ajustes (no es un dato oficial); aporte y meta empiezan en 0.
 */
export const SETTINGS_POR_DEFECTO = {
  inflacionAnual: 0.05,
  aporteMensual: 0,
  metaAhorro: 0,
} as const satisfies Settings
