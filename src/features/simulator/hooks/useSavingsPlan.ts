import { addMonths } from 'date-fns'
import {
  hoyIso,
  mesParaMeta,
  parseIsoDate,
  proyectarAhorro,
  toIsoDate,
  type Proyeccion,
  type PuntoProyeccion,
} from '@/domain/finance'
import { parseEntero, parsePesos, parsePorcentaje } from '@/shared/lib/parse'

export interface PlanInput {
  capitalInicial: string
  aporteMensual: string
  tasa: string
  anios: string
  inflacion: string
}

export interface PlanResult {
  proyeccion: Proyeccion
  final: PuntoProyeccion
  meses: number
  /** Inflación anual usada (fracción). */
  inflacion: number
  /** Meta de ahorro de Ajustes (0 = sin meta). */
  meta: number
  /** Mes en que se alcanza la meta, o null. */
  mesMeta: number | null
  /** Fecha estimada (yyyy-MM) en que se alcanza la meta. */
  fechaMeta: string | null
}

export const MAX_ANIOS_PLAN = 30

/** Valida las entradas del plan; null si alguna no es válida. */
export function parsePlanInput(input: PlanInput) {
  const capital = input.capitalInicial.trim() === '' ? 0 : parsePesos(input.capitalInicial)
  const aporte = input.aporteMensual.trim() === '' ? 0 : parsePesos(input.aporteMensual)
  const tasa = parsePorcentaje(input.tasa)
  const anios = parseEntero(input.anios)
  const inflacion = input.inflacion.trim() === '' ? 0 : parsePorcentaje(input.inflacion)
  if (
    capital === null ||
    aporte === null ||
    tasa === null ||
    tasa < 0 ||
    tasa > 1 ||
    anios === null ||
    anios < 1 ||
    anios > MAX_ANIOS_PLAN ||
    inflacion === null ||
    inflacion <= -0.5 ||
    inflacion > 5
  ) {
    return null
  }
  return { capital, aporte, tasa, anios, inflacion }
}

/**
 * Plan de ahorro: proyección mes a mes (dominio) y cuándo se alcanza la meta.
 * Devuelve null mientras las entradas no sean válidas.
 */
export function calcularPlan(input: PlanInput, meta: number, hoy = hoyIso()): PlanResult | null {
  const datos = parsePlanInput(input)
  if (!datos) return null
  const meses = datos.anios * 12
  const proyeccion = proyectarAhorro({
    capitalInicial: datos.capital,
    aporteMensual: datos.aporte,
    tasaEA: datos.tasa,
    inflacionAnual: datos.inflacion,
    meses,
  })
  const final = proyeccion.serie[meses]
  if (!final) return null
  const mesMeta = mesParaMeta(proyeccion.serie, meta)
  return {
    proyeccion,
    final,
    meses,
    inflacion: datos.inflacion,
    meta,
    mesMeta,
    fechaMeta:
      mesMeta === null ? null : toIsoDate(addMonths(parseIsoDate(hoy), mesMeta)).slice(0, 7),
  }
}
