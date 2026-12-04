import { RETENCION_FUENTE } from './constants'
import { toPesos } from './money'
import { tasaMensual } from './rates'
import type { Pesos, Rate } from './types'

export interface ParametrosProyeccion {
  /** Saldo inicial (p. ej. capital activo actual). */
  capitalInicial: Pesos
  /** Aporte que se suma al final de cada mes. */
  aporteMensual: Pesos
  /** Tasa E.A. esperada (p. ej. la promedio ponderada del portafolio). */
  tasaEA: Rate
  /** Inflación anual para calcular el valor en pesos de hoy. Por defecto 0. */
  inflacionAnual?: Rate
  /** Meses a proyectar. Por defecto 60 (5 años). */
  meses?: number
}

export interface PuntoProyeccion {
  mes: number
  saldo: Pesos
  /** Capital inicial + aportes acumulados. */
  aportado: Pesos
  interesesNetos: Pesos
  retencion: Pesos
  /** Saldo en pesos de hoy (descontando la inflación). */
  saldoReal: Pesos
}

export interface Proyeccion {
  serie: PuntoProyeccion[]
  /** Hitos a 1, 3 y 5 años (si la proyección alcanza esos meses). */
  hitos: { anios: 1 | 3 | 5; punto: PuntoProyeccion }[]
}

/**
 * Proyecta el ahorro con aporte mensual y reinversión de intereses netos.
 * Cada mes: intereses = saldo × i_m; se descuenta la retención y se suma el
 * aporte al final del mes. Los montos se redondean a pesos cada mes.
 *
 * Fórmulas:
 *   i_m = (1 + EA)^(1/12) − 1
 *   saldo_{t+1} = saldo_t + round(saldo_t × i_m) − retención + aporte
 *   saldoReal_t = saldo_t / (1 + inflación)^(t/12)
 * @example proyectarAhorro({ capitalInicial: 0, aporteMensual: 1_000_000, tasaEA: 0, meses: 12 })
 *          // serie[12].saldo = 12_000_000
 */
export function proyectarAhorro(params: ParametrosProyeccion): Proyeccion {
  const { capitalInicial, aporteMensual, tasaEA, inflacionAnual = 0, meses = 60 } = params
  if (!Number.isInteger(meses) || meses < 0) throw new RangeError(`Meses inválidos: ${meses}`)

  const im = tasaMensual(tasaEA)
  const serie: PuntoProyeccion[] = [
    {
      mes: 0,
      saldo: capitalInicial,
      aportado: capitalInicial,
      interesesNetos: 0,
      retencion: 0,
      saldoReal: capitalInicial,
    },
  ]

  let saldo = capitalInicial
  let aportado = capitalInicial
  let interesesNetos = 0
  let retencion = 0

  for (let mes = 1; mes <= meses; mes++) {
    const bruto = toPesos(saldo * im)
    const ret = bruto > 0 ? toPesos(bruto * RETENCION_FUENTE) : 0
    saldo += bruto - ret + aporteMensual
    aportado += aporteMensual
    interesesNetos += bruto - ret
    retencion += ret
    serie.push({
      mes,
      saldo,
      aportado,
      interesesNetos,
      retencion,
      saldoReal: toPesos(saldo / Math.pow(1 + inflacionAnual, mes / 12)),
    })
  }

  const hitos = ([1, 3, 5] as const).flatMap((anios) => {
    const punto = serie[anios * 12]
    return punto ? [{ anios, punto }] : []
  })

  return { serie, hitos }
}
