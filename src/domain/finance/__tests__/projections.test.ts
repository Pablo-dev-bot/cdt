import { describe, expect, it } from 'vitest'
import { proyectarAhorro } from '../projections'

describe('proyectarAhorro', () => {
  it('sin tasa, el saldo es capital + aportes', () => {
    const { serie } = proyectarAhorro({
      capitalInicial: 1_000_000,
      aporteMensual: 500_000,
      tasaEA: 0,
      meses: 12,
    })
    expect(serie).toHaveLength(13)
    expect(serie[12]).toMatchObject({
      saldo: 7_000_000,
      aportado: 7_000_000,
      interesesNetos: 0,
      retencion: 0,
    })
  })

  it('mes 1: intereses sobre el saldo, menos retención, más aporte', () => {
    const { serie } = proyectarAhorro({
      capitalInicial: 1_000_000,
      aporteMensual: 100_000,
      tasaEA: 0.12,
      meses: 1,
    })
    // i_m = 1,12^(1/12) − 1 → bruto 9.489, retención 380, neto 9.109
    expect(serie[1]).toMatchObject({
      saldo: 1_000_000 + 9_109 + 100_000,
      aportado: 1_100_000,
      interesesNetos: 9_109,
      retencion: 380,
    })
  })

  it('reinvierte: sin aportes, 12 meses ≈ un año a la E.A. neta', () => {
    const { serie } = proyectarAhorro({
      capitalInicial: 10_000_000,
      aporteMensual: 0,
      tasaEA: 0.1,
      meses: 12,
    })
    const saldo = serie[12]?.saldo ?? 0
    // La retención mensual reduce la tasa efectiva a ≈ 9,59 % E.A.
    expect(saldo).toBeGreaterThan(10_950_000)
    expect(saldo).toBeLessThan(11_000_000)
    for (const p of serie) expect(p.saldo).toBe(p.aportado + p.interesesNetos)
  })

  it('hitos a 1, 3 y 5 años y saldo real con inflación', () => {
    const { hitos, serie } = proyectarAhorro({
      capitalInicial: 0,
      aporteMensual: 1_000_000,
      tasaEA: 0,
      inflacionAnual: 0.05,
    })
    expect(serie).toHaveLength(61)
    expect(hitos.map((h) => [h.anios, h.punto.saldo])).toEqual([
      [1, 12_000_000],
      [3, 36_000_000],
      [5, 60_000_000],
    ])
    expect(serie[12]?.saldoReal).toBe(Math.round(12_000_000 / 1.05))
  })

  it('omite hitos fuera del horizonte y rechaza meses inválidos', () => {
    expect(
      proyectarAhorro({ capitalInicial: 0, aporteMensual: 0, tasaEA: 0.1, meses: 24 }).hitos,
    ).toHaveLength(1)
    expect(() =>
      proyectarAhorro({ capitalInicial: 0, aporteMensual: 0, tasaEA: 0.1, meses: -1 }),
    ).toThrow(RangeError)
  })
})
