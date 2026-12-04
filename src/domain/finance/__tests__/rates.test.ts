import { describe, expect, it } from 'vitest'
import { toPesos } from '../money'
import {
  aplicarRetencion,
  eaANominalMensual,
  interesesPorDias,
  nominalMensualAEa,
  sumarIntereses,
  tasaMensual,
  tasaPeriodica,
  tasaReal,
} from '../rates'

describe('tasaPeriodica', () => {
  it('i_p = (1 + EA)^(días/base) − 1', () => {
    expect(tasaPeriodica(0.1, 180, 360)).toBeCloseTo(0.0488088482, 10)
    expect(tasaPeriodica(0.1, 360, 360)).toBeCloseTo(0.1, 12)
    expect(tasaPeriodica(0.1, 365, 365)).toBeCloseTo(0.1, 12)
  })

  it('es 0 con 0 días', () => {
    expect(tasaPeriodica(0.1, 0, 360)).toBe(0)
  })

  it('rechaza valores imposibles', () => {
    expect(() => tasaPeriodica(-1, 30, 360)).toThrow(RangeError)
    expect(() => tasaPeriodica(0.1, -1, 360)).toThrow(RangeError)
    expect(() => tasaPeriodica(Number.NaN, 30, 360)).toThrow(RangeError)
  })
})

describe('E.A. ↔ NMV', () => {
  it('NMV = 12 × ((1 + EA)^(1/12) − 1)', () => {
    expect(eaANominalMensual(0.1)).toBeCloseTo(0.0956896851, 9)
    expect(eaANominalMensual(0.12)).toBeCloseTo(0.1138655152, 9)
  })

  it('la conversión inversa recupera la E.A.', () => {
    for (const ea of [0.05, 0.1, 0.1325]) {
      expect(nominalMensualAEa(eaANominalMensual(ea))).toBeCloseTo(ea, 12)
    }
  })

  it('tasa mensual = NMV / 12', () => {
    expect(tasaMensual(0.1)).toBeCloseTo(eaANominalMensual(0.1) / 12, 12)
  })
})

describe('tasaReal', () => {
  it('(1 + EA) / (1 + inflación) − 1', () => {
    expect(tasaReal(0.1, 0.05)).toBeCloseTo(0.047619, 6)
  })

  it('es negativa si la inflación supera la tasa', () => {
    expect(tasaReal(0.04, 0.05)).toBeLessThan(0)
  })
})

describe('retención en la fuente', () => {
  it('reproduce el caso de prueba: bruto $48.809 · retención $1.952 · neto $46.857', () => {
    expect(interesesPorDias(1_000_000, 0.1, 180, 360)).toEqual({
      bruto: 48_809,
      retencion: 1_952,
      neto: 46_857,
    })
  })

  it('cumple bruto = retención + neto y nunca grava capital', () => {
    for (const x of [0.4, 1, 99.5, 12_345.67, 48_808.85]) {
      const r = aplicarRetencion(x)
      expect(r.bruto).toBe(r.retencion + r.neto)
      expect(r.retencion).toBe(toPesos(r.bruto * 0.04))
    }
  })

  it('no retiene sobre intereses nulos o negativos', () => {
    expect(aplicarRetencion(0)).toEqual({ bruto: 0, retencion: 0, neto: 0 })
    expect(aplicarRetencion(-100).retencion).toBe(0)
  })

  it('suma desgloses', () => {
    expect(
      sumarIntereses([
        { bruto: 10, retencion: 1, neto: 9 },
        { bruto: 20, retencion: 1, neto: 19 },
      ]),
    ).toEqual({ bruto: 30, retencion: 2, neto: 28 })
  })
})

describe('toPesos', () => {
  it('redondea la mitad hacia arriba y corrige coma flotante', () => {
    expect(toPesos(1952.5)).toBe(1953)
    expect(toPesos(1952.49)).toBe(1952)
    expect(toPesos(1.005 * 1000)).toBe(1005)
    expect(toPesos(-0.4)).toBe(0)
    expect(Object.is(toPesos(-0.4), -0)).toBe(false)
  })

  it('rechaza valores no finitos', () => {
    expect(() => toPesos(Number.POSITIVE_INFINITY)).toThrow(RangeError)
  })
})
