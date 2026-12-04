import { describe, expect, it } from 'vitest'
import { generarAlertas } from '../alerts'
import { makeBank, makePosicion } from './fixtures'

const hoy = '2026-12-04'
const base = { bancos: [makeBank()], settings: { inflacionAnual: 0.05 }, hoy }

describe('generarAlertas', () => {
  it('sin problemas no genera alertas', () => {
    expect(
      generarAlertas({ ...base, posiciones: [makePosicion({ fechaVencimiento: '2027-06-01' })] }),
    ).toEqual([])
  })

  it('avisa vencimientos en ≤ 7 días (incluido hoy) y no a 8 días', () => {
    const alertas = generarAlertas({
      ...base,
      posiciones: [
        makePosicion({ id: 'hoy', fechaVencimiento: '2026-12-04' }),
        makePosicion({ id: 'siete', fechaVencimiento: '2026-12-11' }),
        makePosicion({ id: 'ocho', fechaVencimiento: '2026-12-12' }),
      ],
    })
    expect(alertas).toEqual([
      { tipo: 'vencimiento_proximo', severidad: 'warn', posicionId: 'hoy', diasRestantes: 0 },
      { tipo: 'vencimiento_proximo', severidad: 'warn', posicionId: 'siete', diasRestantes: 7 },
    ])
  })

  it('avisa CDT activos ya vencidos sin gestionar', () => {
    const [alerta] = generarAlertas({
      ...base,
      posiciones: [makePosicion({ id: 'v', fechaVencimiento: '2026-12-01' })],
    })
    expect(alerta).toEqual({
      tipo: 'vencido_sin_gestionar',
      severidad: 'warn',
      posicionId: 'v',
      diasVencido: 3,
    })
  })

  it('riesgo Fogafín solo por encima de $50.000.000 en un banco', () => {
    const lejos = '2027-12-01'
    const enLimite = generarAlertas({
      ...base,
      posiciones: [makePosicion({ capital: 50_000_000, fechaVencimiento: lejos })],
    })
    expect(enLimite).toEqual([])

    const excedido = generarAlertas({
      ...base,
      posiciones: [
        makePosicion({ id: '1', capital: 30_000_000, fechaVencimiento: lejos }),
        makePosicion({ id: '2', capital: 20_000_001, fechaVencimiento: lejos }),
        makePosicion({ id: '3', capital: 90_000_000, fechaVencimiento: lejos, activo: false }),
      ],
    })
    expect(excedido).toEqual([
      {
        tipo: 'limite_fogafin',
        severidad: 'risk',
        institucionId: 'bank-a',
        capital: 50_000_001,
        exceso: 1,
      },
    ])
  })

  it('tasa sin actualizar hace más de 30 días', () => {
    const alertas = generarAlertas({
      ...base,
      posiciones: [],
      bancos: [
        makeBank({ id: 'ok', fechaActualizacionTasa: '2026-11-04' }), // 30 días
        makeBank({ id: 'viejo', fechaActualizacionTasa: '2026-11-03' }), // 31 días
      ],
    })
    expect(alertas).toEqual([
      { tipo: 'tasa_desactualizada', severidad: 'warn', bankId: 'viejo', diasSinActualizar: 31 },
    ])
  })

  it('tasa real negativa, ordenada antes que las alertas ámbar', () => {
    const alertas = generarAlertas({
      ...base,
      settings: { inflacionAnual: 0.08 },
      posiciones: [makePosicion({ tasaEA: 0.07, fechaVencimiento: '2026-12-05' })],
    })
    expect(alertas.map((a) => a.tipo)).toEqual(['tasa_real_negativa', 'vencimiento_proximo'])
    const [real] = alertas
    expect(real?.tipo === 'tasa_real_negativa' && real.tasaReal).toBeCloseTo(1.07 / 1.08 - 1, 12)
  })
})
