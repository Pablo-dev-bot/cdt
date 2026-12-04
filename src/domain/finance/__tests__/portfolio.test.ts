import { describe, expect, it } from 'vitest'
import {
  capitalInvertido,
  distribucionPorInstitucion,
  progresoMeta,
  proximoVencimiento,
  resumenPortafolio,
  tasaPromedioPonderada,
  vencimientosPorMes,
} from '../portfolio'
import { makePosicion } from './fixtures'

const posiciones = [
  makePosicion({ id: 'a', capital: 1_000_000, tasaEA: 0.1, institucionId: 'b1' }),
  makePosicion({
    id: 'b',
    capital: 3_000_000,
    tasaEA: 0.12,
    institucionId: 'b2',
    fechaVencimiento: '2027-01-15',
    rendimiento: { bruto: 100, retencion: 4, neto: 96 },
    devengado: { bruto: 50, retencion: 2, neto: 48 },
  }),
  makePosicion({
    id: 'c',
    capital: 9_000_000,
    tasaEA: 0.2,
    institucionId: 'b1',
    activo: false,
  }),
]

describe('capital y tasa ponderada', () => {
  it('solo cuenta posiciones activas', () => {
    expect(capitalInvertido(posiciones)).toBe(4_000_000)
  })

  it('Σ(monto × tasa) / Σ montos', () => {
    expect(tasaPromedioPonderada(posiciones)).toBeCloseTo(0.115, 12)
  })

  it('es null sin capital activo', () => {
    expect(tasaPromedioPonderada([])).toBeNull()
  })
})

describe('distribucionPorInstitucion', () => {
  it('agrupa por banco, de mayor a menor, con participación', () => {
    expect(distribucionPorInstitucion(posiciones)).toEqual([
      { institucionId: 'b2', capital: 3_000_000, participacion: 0.75, cantidad: 1 },
      { institucionId: 'b1', capital: 1_000_000, participacion: 0.25, cantidad: 1 },
    ])
  })
})

describe('vencimientosPorMes', () => {
  it('agrupa por mes de vencimiento en orden cronológico', () => {
    const extra = makePosicion({ id: 'd', fechaVencimiento: '2026-06-01', capital: 500_000 })
    expect(vencimientosPorMes([...posiciones, extra])).toEqual([
      { mes: '2026-06', capital: 1_500_000, interesesNetos: 0, cantidad: 2 },
      { mes: '2027-01', capital: 3_000_000, interesesNetos: 96, cantidad: 1 },
    ])
  })

  it('ignora posiciones sin vencimiento', () => {
    expect(vencimientosPorMes([makePosicion({ fechaVencimiento: null })])).toEqual([])
  })
})

describe('proximoVencimiento', () => {
  it('elige el vencimiento más cercano desde hoy (incluido)', () => {
    expect(proximoVencimiento(posiciones, '2026-01-01')?.id).toBe('a')
    expect(proximoVencimiento(posiciones, '2026-06-30')?.id).toBe('a')
    expect(proximoVencimiento(posiciones, '2026-07-01')?.id).toBe('b')
    expect(proximoVencimiento(posiciones, '2027-02-01')).toBeNull()
  })
})

describe('progresoMeta', () => {
  it('calcula avance y faltante', () => {
    expect(progresoMeta(25_000_000, 100_000_000)).toEqual({
      meta: 100_000_000,
      actual: 25_000_000,
      progreso: 0.25,
      faltante: 75_000_000,
    })
  })

  it('se limita a 100 % y tolera meta 0', () => {
    expect(progresoMeta(200, 100).progreso).toBe(1)
    expect(progresoMeta(200, 100).faltante).toBe(0)
    expect(progresoMeta(100, 0).progreso).toBe(1)
  })
})

describe('resumenPortafolio', () => {
  it('combina los KPIs del dashboard', () => {
    const r = resumenPortafolio(posiciones, '2026-01-01', {
      inflacionAnual: 0.05,
      aporteMensual: 1_000_000,
      metaAhorro: 8_000_000,
    })
    expect(r.capitalInvertido).toBe(4_000_000)
    expect(r.devengado).toEqual({ bruto: 50, retencion: 2, neto: 48 })
    expect(r.proyectado).toEqual({ bruto: 100, retencion: 4, neto: 96 })
    expect(r.valorActual).toBe(4_000_048)
    expect(r.tasaPromedioPonderada).toBeCloseTo(0.115, 12)
    expect(r.tasaRealPromedio).toBeCloseTo(1.115 / 1.05 - 1, 12)
    expect(r.proximoVencimiento?.id).toBe('a')
    expect(r.meta.progreso).toBeCloseTo(0.500006, 6)
    expect(r.cantidadActivas).toBe(2)
  })

  it('portafolio vacío', () => {
    const r = resumenPortafolio([], '2026-01-01', {
      inflacionAnual: 0.05,
      aporteMensual: 0,
      metaAhorro: 0,
    })
    expect(r.capitalInvertido).toBe(0)
    expect(r.tasaPromedioPonderada).toBeNull()
    expect(r.tasaRealPromedio).toBeNull()
    expect(r.proximoVencimiento).toBeNull()
  })
})
