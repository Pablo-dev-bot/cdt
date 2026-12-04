import { RETENCION_FUENTE } from './constants'
import { toPesos } from './money'
import type { BaseDias, InterestBreakdown, Pesos, Rate } from './types'

function assertTasa(ea: Rate): void {
  if (!Number.isFinite(ea) || ea <= -1) throw new RangeError(`Tasa E.A. inválida: ${ea}`)
}

/**
 * Tasa efectiva para un periodo de `dias` a partir de una tasa efectiva anual.
 *
 * Fórmula: i_p = (1 + EA)^(días / baseDias) − 1
 * @example tasaPeriodica(0.10, 180, 360) // 0.048808848… (4,88 %)
 */
export function tasaPeriodica(ea: Rate, dias: number, baseDias: BaseDias): Rate {
  assertTasa(ea)
  if (!Number.isFinite(dias) || dias < 0) throw new RangeError(`Días inválidos: ${dias}`)
  return Math.pow(1 + ea, dias / baseDias) - 1
}

/**
 * Convierte una tasa efectiva anual en nominal anual mes vencido (NMV).
 *
 * Fórmula: NMV = 12 × ((1 + EA)^(1/12) − 1)
 * @example eaANominalMensual(0.10) // 0.095689685… (9,57 % NMV)
 */
export function eaANominalMensual(ea: Rate): Rate {
  assertTasa(ea)
  return 12 * (Math.pow(1 + ea, 1 / 12) - 1)
}

/**
 * Convierte una nominal anual mes vencido en efectiva anual (inversa de la NMV).
 *
 * Fórmula: EA = (1 + NMV / 12)^12 − 1
 * @example nominalMensualAEa(0.095689685) // ≈ 0.10
 */
export function nominalMensualAEa(nmv: Rate): Rate {
  if (!Number.isFinite(nmv) || nmv <= -12) throw new RangeError(`Tasa NMV inválida: ${nmv}`)
  return Math.pow(1 + nmv / 12, 12) - 1
}

/**
 * Tasa real: rendimiento descontando la inflación (ecuación de Fisher).
 *
 * Fórmula: r = (1 + EA) / (1 + inflación) − 1
 * @example tasaReal(0.10, 0.05) // 0.047619… (4,76 %)
 * @example tasaReal(0.04, 0.05) // −0.00952… (pierdes poder adquisitivo)
 */
export function tasaReal(ea: Rate, inflacion: Rate): Rate {
  assertTasa(ea)
  if (!Number.isFinite(inflacion) || inflacion <= -1) {
    throw new RangeError(`Inflación inválida: ${inflacion}`)
  }
  return (1 + ea) / (1 + inflacion) - 1
}

/**
 * Tasa efectiva mensual equivalente a una E.A.
 *
 * Fórmula: i_m = (1 + EA)^(1/12) − 1
 * @example tasaMensual(0.10) // 0.0079741404…
 */
export function tasaMensual(ea: Rate): Rate {
  assertTasa(ea)
  return Math.pow(1 + ea, 1 / 12) - 1
}

/**
 * Aplica la retención en la fuente (4 %) sobre intereses brutos, nunca sobre capital.
 * Los montos se redondean a pesos enteros y el neto se obtiene por diferencia,
 * de modo que siempre `bruto = retencion + neto`.
 *
 * Fórmulas: bruto = round(intereses) · retención = round(bruto × 4 %) · neto = bruto − retención
 * @example aplicarRetencion(48808.85) // { bruto: 48809, retencion: 1952, neto: 46857 }
 */
export function aplicarRetencion(interesesBrutos: number): InterestBreakdown {
  const bruto = toPesos(interesesBrutos)
  // La retención solo existe sobre rendimientos positivos.
  const retencion = bruto > 0 ? toPesos(bruto * RETENCION_FUENTE) : 0
  return { bruto, retencion, neto: bruto - retencion }
}

/**
 * Intereses de un capital durante `dias`, con retención aplicada.
 *
 * Fórmula: intereses = capital × ((1 + EA)^(días / base) − 1)
 * @example interesesPorDias(1_000_000, 0.10, 180, 360)
 *          // { bruto: 48809, retencion: 1952, neto: 46857 }
 */
export function interesesPorDias(
  capital: Pesos,
  ea: Rate,
  dias: number,
  baseDias: BaseDias,
): InterestBreakdown {
  return aplicarRetencion(capital * tasaPeriodica(ea, dias, baseDias))
}

/** Suma desgloses de intereses conservando la invariante bruto = retención + neto. */
export function sumarIntereses(items: readonly InterestBreakdown[]): InterestBreakdown {
  return items.reduce<InterestBreakdown>(
    (total, item) => ({
      bruto: total.bruto + item.bruto,
      retencion: total.retencion + item.retencion,
      neto: total.neto + item.neto,
    }),
    { bruto: 0, retencion: 0, neto: 0 },
  )
}
