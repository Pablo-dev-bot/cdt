import { describe, expect, it } from 'vitest'
import { SETTINGS_POR_DEFECTO, resumenPortafolio } from '@/domain/finance'
import { duracion } from '../lib/duracion'
import { simulatorDefaults } from '../lib/defaults'
import { calcularPlan, type PlanInput } from './useSavingsPlan'

const base: PlanInput = {
  capitalInicial: '',
  aporteMensual: '1.000.000',
  tasa: '0',
  anios: '2',
  inflacion: '0',
}

describe('calcularPlan', () => {
  it('sin tasa: saldo = aportes; meta alcanzada en el mes exacto', () => {
    const plan = calcularPlan(base, 12_000_000, '2026-12-04')
    expect(plan?.meses).toBe(24)
    expect(plan?.final).toMatchObject({ saldo: 24_000_000, aportado: 24_000_000 })
    expect(plan?.mesMeta).toBe(12)
    expect(plan?.fechaMeta).toBe('2027-12')
  })

  it('con tasa: intereses netos reinvertidos y retención acumulada', () => {
    const plan = calcularPlan({ ...base, capitalInicial: '10.000.000', tasa: '12', anios: '1' }, 0)
    expect(plan?.final.saldo).toBe((plan?.final.aportado ?? 0) + (plan?.final.interesesNetos ?? 0))
    expect(plan?.final.retencion).toBeGreaterThan(0)
    expect(plan?.mesMeta).toBeNull()
  })

  it('meta no alcanzada en el horizonte', () => {
    expect(calcularPlan(base, 100_000_000)?.mesMeta).toBeNull()
  })

  it('entradas inválidas devuelven null', () => {
    expect(calcularPlan({ ...base, anios: '0' }, 0)).toBeNull()
    expect(calcularPlan({ ...base, anios: '31' }, 0)).toBeNull()
    expect(calcularPlan({ ...base, tasa: '150' }, 0)).toBeNull()
    expect(calcularPlan({ ...base, tasa: '' }, 0)).toBeNull()
    expect(calcularPlan({ ...base, aporteMensual: 'abc' }, 0)).toBeNull()
  })
})

describe('duracion', () => {
  it('meses y años en texto', () => {
    expect(duracion(1)).toBe('1 mes')
    expect(duracion(8)).toBe('8 meses')
    expect(duracion(12)).toBe('1 año')
    expect(duracion(41)).toBe('3 años y 5 meses')
  })
})

describe('simulatorDefaults', () => {
  it('usa tu aporte, el plazo más común, tu tasa promedio y el valor actual', () => {
    const resumen = resumenPortafolio(
      [
        {
          id: 'p',
          tipo: 'cdt',
          institucionId: 'b',
          capital: 2_000_000,
          tasaEA: 0.105,
          fechaInicio: '2026-01-01',
          fechaVencimiento: '2027-01-01',
          activo: true,
          rendimiento: { bruto: 0, retencion: 0, neto: 0 },
          devengado: { bruto: 100, retencion: 4, neto: 96 },
        },
      ],
      '2026-12-04',
      SETTINGS_POR_DEFECTO,
    )
    const d = simulatorDefaults({
      resumen,
      settings: { inflacionAnual: 0.052, aporteMensual: 500_000, metaAhorro: 0 },
      banks: [
        {
          id: 'a',
          nombre: 'A',
          color: '#257de0',
          tasaEA: 0.1,
          fechaActualizacionTasa: '2026-12-01',
          montoMinimo: 0,
          plazosDisponibles: [90, 360],
        },
        {
          id: 'b',
          nombre: 'B',
          color: '#f47230',
          tasaEA: 0.12,
          fechaActualizacionTasa: '2026-12-01',
          montoMinimo: 0,
          plazosDisponibles: [360],
        },
      ],
    })
    expect(d.compare).toMatchObject({ monto: '500.000', plazoDias: '360' })
    expect(d.plan).toEqual({
      capitalInicial: '2.000.096',
      aporteMensual: '500.000',
      tasa: '10,5',
      anios: '5',
      inflacion: '5,2',
    })
  })

  it('sin portafolio ni aporte: monto sugerido y mejor tasa del catálogo', () => {
    const resumen = resumenPortafolio([], '2026-12-04', SETTINGS_POR_DEFECTO)
    const d = simulatorDefaults({
      resumen,
      settings: SETTINGS_POR_DEFECTO,
      banks: [
        {
          id: 'a',
          nombre: 'A',
          color: '#257de0',
          tasaEA: 0.11,
          fechaActualizacionTasa: '2026-12-01',
          montoMinimo: 0,
          plazosDisponibles: [],
        },
      ],
    })
    expect(d.compare).toMatchObject({ monto: '1.000.000', plazoDias: '180' })
    expect(d.plan).toMatchObject({ capitalInicial: '', aporteMensual: '', tasa: '11' })
  })
})
