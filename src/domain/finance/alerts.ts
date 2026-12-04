import { LIMITE_FOGAFIN, UMBRALES_ALERTA } from './constants'
import { diffDays } from './dates'
import { distribucionPorInstitucion, posicionesActivas, tasaPromedioPonderada } from './portfolio'
import type { Posicion } from './portfolio'
import { tasaReal } from './rates'
import type { Bank, IsoDate, Pesos, Rate, Settings } from './types'

/** risk = riesgo (rojo) · warn = alerta (ámbar). La UI agrega ícono y texto. */
export type Severidad = 'warn' | 'risk'

export type Alerta =
  | {
      tipo: 'vencimiento_proximo'
      severidad: 'warn'
      posicionId: string
      /** 0 = vence hoy. */
      diasRestantes: number
    }
  | { tipo: 'vencido_sin_gestionar'; severidad: 'warn'; posicionId: string; diasVencido: number }
  | {
      tipo: 'limite_fogafin'
      severidad: 'risk'
      institucionId: string
      capital: Pesos
      exceso: Pesos
    }
  | { tipo: 'tasa_desactualizada'; severidad: 'warn'; bankId: string; diasSinActualizar: number }
  | { tipo: 'tasa_real_negativa'; severidad: 'risk'; tasaReal: Rate }

export interface EntradaAlertas {
  posiciones: readonly Posicion[]
  bancos: readonly Bank[]
  settings: Pick<Settings, 'inflacionAnual'>
  hoy: IsoDate
}

/**
 * Reglas de alerta del dashboard:
 * - Vence en ≤ 7 días (o ya venció y sigue activo).
 * - Más de $50.000.000 de capital en un mismo banco (límite de Fogafín).
 * - Tasa de un banco sin actualizar hace más de 30 días.
 * - Tasa real promedio negativa: (1 + EA) / (1 + inflación) − 1 < 0.
 * Ordenadas: primero riesgo, luego alerta.
 * @example generarAlertas({ posiciones, bancos, settings, hoy: '2026-12-04' })
 */
export function generarAlertas({ posiciones, bancos, settings, hoy }: EntradaAlertas): Alerta[] {
  const alertas: Alerta[] = []
  const activas = posicionesActivas(posiciones)

  for (const p of activas) {
    if (!p.fechaVencimiento) continue
    const dias = diffDays(hoy, p.fechaVencimiento)
    if (dias < 0) {
      alertas.push({
        tipo: 'vencido_sin_gestionar',
        severidad: 'warn',
        posicionId: p.id,
        diasVencido: -dias,
      })
    } else if (dias <= UMBRALES_ALERTA.diasVencimientoProximo) {
      alertas.push({
        tipo: 'vencimiento_proximo',
        severidad: 'warn',
        posicionId: p.id,
        diasRestantes: dias,
      })
    }
  }

  for (const g of distribucionPorInstitucion(activas)) {
    if (g.capital > LIMITE_FOGAFIN) {
      alertas.push({
        tipo: 'limite_fogafin',
        severidad: 'risk',
        institucionId: g.institucionId,
        capital: g.capital,
        exceso: g.capital - LIMITE_FOGAFIN,
      })
    }
  }

  for (const banco of bancos) {
    const dias = diffDays(banco.fechaActualizacionTasa, hoy)
    if (dias > UMBRALES_ALERTA.diasTasaDesactualizada) {
      alertas.push({
        tipo: 'tasa_desactualizada',
        severidad: 'warn',
        bankId: banco.id,
        diasSinActualizar: dias,
      })
    }
  }

  const promedio = tasaPromedioPonderada(activas)
  if (promedio !== null) {
    const real = tasaReal(promedio, settings.inflacionAnual)
    if (real < 0) alertas.push({ tipo: 'tasa_real_negativa', severidad: 'risk', tasaReal: real })
  }

  return alertas.sort((a, b) => (a.severidad === b.severidad ? 0 : a.severidad === 'risk' ? -1 : 1))
}
