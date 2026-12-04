import { describe, expect, it } from 'vitest'
import { tasaPeriodoCdt } from '../cdt'
import { hoyIso, toIsoDate } from '../dates'
import { esPesosValidos } from '../money'
import { compararBancos } from '../simulator'
import { validarCdt } from '../../investments'
import { makeBank } from './fixtures'

describe('casos borde del dominio', () => {
  it('esPesosValidos: enteros seguros ≥ 0', () => {
    expect(esPesosValidos(0)).toBe(true)
    expect(esPesosValidos(1_000_000)).toBe(true)
    expect(esPesosValidos(-1)).toBe(false)
    expect(esPesosValidos(10.5)).toBe(false)
    expect(esPesosValidos(Number.MAX_SAFE_INTEGER + 1)).toBe(false)
  })

  it('hoyIso usa el calendario local', () => {
    expect(hoyIso()).toBe(toIsoDate(new Date()))
  })

  it('tasaPeriodoCdt = tasa del plazo completo', () => {
    expect(tasaPeriodoCdt({ tasaEA: 0.1, plazoDias: 180, baseDias: 360 })).toBeCloseTo(
      0.0488088482,
      9,
    )
  })

  it('validarCdt detecta periodicidad, base y estado inválidos (datos externos)', () => {
    const issues = validarCdt({
      bankId: 'b',
      montoInvertido: 1,
      tasaEA: 0.1,
      plazoDias: 30,
      fechaApertura: '2026-01-01',
      periodicidadPago: 'diaria' as never,
      baseDias: 300 as never,
      estado: 'raro' as never,
      renovacionAutomatica: false,
    })
    expect(issues.map((i) => i.codigo)).toEqual([
      'periodicidad_invalida',
      'base_invalida',
      'estado_invalido',
    ])
  })

  it('compararBancos: si ningún banco admite el monto no hay "mejor" ni diferencias', () => {
    const r = compararBancos(
      [
        makeBank({ id: 'a', montoMinimo: 10_000_000 }),
        makeBank({ id: 'b', montoMinimo: 5_000_000, tasaEA: 0.12 }),
      ],
      {
        monto: 1_000_000,
        plazoDias: 180,
        periodicidadPago: 'al_vencimiento',
        baseDias: 360,
        fechaApertura: '2026-12-04',
      },
    )
    expect(r.every((o) => !o.esMejor && o.diferenciaVsMejor === 0 && o.bajoMinimo)).toBe(true)
  })

  it('compararBancos: monto 0 da rentabilidad 0 (sin dividir por cero)', () => {
    const [o] = compararBancos([makeBank()], {
      monto: 0,
      plazoDias: 180,
      periodicidadPago: 'mensual',
      baseDias: 365,
      fechaApertura: '2026-12-04',
    })
    expect(o?.rentabilidadNeta).toBe(0)
    expect(o?.numeroPagos).toBe(6)
  })
})
