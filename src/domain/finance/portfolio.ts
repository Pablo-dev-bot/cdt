import { diffDays } from './dates'
import { sumPesos } from './money'
import { sumarIntereses, tasaReal } from './rates'
import type { InterestBreakdown, IsoDate, Pesos, Rate, Settings } from './types'

/**
 * Vista común de cualquier inversión (CDT, fondo, cuenta…) para el portafolio.
 * Cada tipo de inversión la produce con `InvestmentType.resumir`, así estas
 * funciones no conocen tipos concretos.
 */
export interface Posicion {
  id: string
  /** Id del tipo de inversión, p. ej. 'cdt'. */
  tipo: string
  /** Banco o entidad donde está el dinero. */
  institucionId: string
  capital: Pesos
  tasaEA: Rate
  fechaInicio: IsoDate
  /** null si no tiene vencimiento (p. ej. una cuenta de ahorro). */
  fechaVencimiento: IsoDate | null
  /** Solo las posiciones activas cuentan en los indicadores. */
  activo: boolean
  /** Intereses esperados durante toda la vida de la posición. */
  rendimiento: InterestBreakdown
  /** Intereses ganados hasta la fecha del resumen. */
  devengado: InterestBreakdown
}

/** @example posicionesActivas([activa, cancelada]) // [activa] */
export function posicionesActivas(posiciones: readonly Posicion[]): Posicion[] {
  return posiciones.filter((p) => p.activo)
}

/**
 * Capital invertido en posiciones activas.
 * Fórmula: Σ capital (solo activas)
 * @example capitalInvertido([{ capital: 1_000_000, activo: true }, { capital: 5, activo: false }]) // 1_000_000
 */
export function capitalInvertido(posiciones: readonly Posicion[]): Pesos {
  return sumPesos(posicionesActivas(posiciones).map((p) => p.capital))
}

/**
 * Tasa promedio ponderada por monto, solo de posiciones activas.
 * Devuelve null si no hay capital activo.
 *
 * Fórmula: Σ(monto × tasa) / Σ montos
 * @example tasaPromedioPonderada([{ capital: 1M, tasaEA: 0.10 }, { capital: 3M, tasaEA: 0.12 }]) // 0.115
 */
export function tasaPromedioPonderada(posiciones: readonly Posicion[]): Rate | null {
  const activas = posicionesActivas(posiciones)
  const total = sumPesos(activas.map((p) => p.capital))
  if (total <= 0) return null
  return activas.reduce((acc, p) => acc + p.capital * p.tasaEA, 0) / total
}

export interface ParticipacionInstitucion {
  institucionId: string
  capital: Pesos
  /** Fracción del capital activo total, entre 0 y 1. */
  participacion: number
  cantidad: number
}

/**
 * Capital activo agrupado por banco/entidad, de mayor a menor.
 * Fórmula: participación = capital_banco / capital_total
 * @example distribucionPorInstitucion(ps) // [{ institucionId: 'b1', capital: 3M, participacion: 0.75, cantidad: 2 }, …]
 */
export function distribucionPorInstitucion(
  posiciones: readonly Posicion[],
): ParticipacionInstitucion[] {
  const activas = posicionesActivas(posiciones)
  const total = sumPesos(activas.map((p) => p.capital))
  const grupos = new Map<string, { capital: Pesos; cantidad: number }>()
  for (const p of activas) {
    const g = grupos.get(p.institucionId) ?? { capital: 0, cantidad: 0 }
    grupos.set(p.institucionId, { capital: g.capital + p.capital, cantidad: g.cantidad + 1 })
  }
  return [...grupos.entries()]
    .map(([institucionId, g]) => ({
      institucionId,
      capital: g.capital,
      cantidad: g.cantidad,
      participacion: total > 0 ? g.capital / total : 0,
    }))
    .sort((a, b) => b.capital - a.capital)
}

export interface VencimientosMes {
  /** Mes en formato `yyyy-MM`. */
  mes: string
  capital: Pesos
  /** Intereses netos que se reciben en esos vencimientos. */
  interesesNetos: Pesos
  cantidad: number
}

/**
 * Capital activo que vence en cada mes, ordenado cronológicamente.
 * @example vencimientosPorMes(ps) // [{ mes: '2027-01', capital: 2M, interesesNetos: 93_714, cantidad: 2 }]
 */
export function vencimientosPorMes(posiciones: readonly Posicion[]): VencimientosMes[] {
  const grupos = new Map<string, VencimientosMes>()
  for (const p of posicionesActivas(posiciones)) {
    if (!p.fechaVencimiento) continue
    const mes = p.fechaVencimiento.slice(0, 7)
    const g = grupos.get(mes) ?? { mes, capital: 0, interesesNetos: 0, cantidad: 0 }
    grupos.set(mes, {
      mes,
      capital: g.capital + p.capital,
      interesesNetos: g.interesesNetos + p.rendimiento.neto,
      cantidad: g.cantidad + 1,
    })
  }
  return [...grupos.values()].sort((a, b) => a.mes.localeCompare(b.mes))
}

/**
 * Posición activa con el vencimiento más cercano a partir de hoy (incluido).
 * @example proximoVencimiento(ps, '2026-12-04') // la que vence primero desde hoy, o null
 */
export function proximoVencimiento(posiciones: readonly Posicion[], hoy: IsoDate): Posicion | null {
  let proxima: Posicion | null = null
  for (const p of posicionesActivas(posiciones)) {
    if (!p.fechaVencimiento || diffDays(hoy, p.fechaVencimiento) < 0) continue
    if (!proxima?.fechaVencimiento || p.fechaVencimiento < proxima.fechaVencimiento) proxima = p
  }
  return proxima
}

export interface ProgresoMeta {
  meta: Pesos
  actual: Pesos
  /** Entre 0 y 1 (1 = meta alcanzada o superada). */
  progreso: number
  faltante: Pesos
}

/**
 * Avance hacia la meta de ahorro.
 * Fórmula: progreso = min(actual / meta, 1) · faltante = max(meta − actual, 0)
 * @example progresoMeta(25_000_000, 100_000_000) // { progreso: 0.25, faltante: 75_000_000, … }
 */
export function progresoMeta(actual: Pesos, meta: Pesos): ProgresoMeta {
  if (meta <= 0) return { meta, actual, progreso: 1, faltante: 0 }
  return {
    meta,
    actual,
    progreso: Math.min(Math.max(actual / meta, 0), 1),
    faltante: Math.max(meta - actual, 0),
  }
}

export interface ResumenPortafolio {
  capitalInvertido: Pesos
  /** Intereses ganados a hoy en posiciones activas. */
  devengado: InterestBreakdown
  /** Intereses de toda la vida de las posiciones activas (neto y retención estimada). */
  proyectado: InterestBreakdown
  /** Capital + intereses netos devengados. */
  valorActual: Pesos
  tasaPromedioPonderada: Rate | null
  tasaRealPromedio: Rate | null
  proximoVencimiento: Posicion | null
  meta: ProgresoMeta
  cantidadActivas: number
}

/**
 * KPIs del dashboard en un solo cálculo.
 * @example resumenPortafolio(posiciones, '2026-12-04', settings)
 */
export function resumenPortafolio(
  posiciones: readonly Posicion[],
  hoy: IsoDate,
  settings: Settings,
): ResumenPortafolio {
  const activas = posicionesActivas(posiciones)
  const capital = capitalInvertido(activas)
  const devengado = sumarIntereses(activas.map((p) => p.devengado))
  const tasa = tasaPromedioPonderada(activas)
  const valorActual = capital + devengado.neto

  return {
    capitalInvertido: capital,
    devengado,
    proyectado: sumarIntereses(activas.map((p) => p.rendimiento)),
    valorActual,
    tasaPromedioPonderada: tasa,
    tasaRealPromedio: tasa === null ? null : tasaReal(tasa, settings.inflacionAnual),
    proximoVencimiento: proximoVencimiento(activas, hoy),
    meta: progresoMeta(valorActual, settings.metaAhorro),
    cantidadActivas: activas.length,
  }
}
