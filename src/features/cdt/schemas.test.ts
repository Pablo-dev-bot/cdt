import { describe, expect, it } from 'vitest'
import { applyPrefill, emptyCdtFormValues } from './schemas'

describe('applyPrefill', () => {
  const base = emptyCdtFormValues('2026-12-04')

  it('aplica monto, plazo, periodicidad y base válidos', () => {
    const v = applyPrefill(
      base,
      new URLSearchParams('monto=2500000&plazo=360&periodicidad=mensual&base=365'),
    )
    expect(v).toMatchObject({
      monto: '2.500.000',
      plazoDias: '360',
      periodicidadPago: 'mensual',
      baseDias: '365',
    })
  })

  it('ignora valores inválidos', () => {
    const v = applyPrefill(
      base,
      new URLSearchParams('monto=-5&plazo=99999&periodicidad=diaria&base=300'),
    )
    expect(v).toEqual(base)
  })
})
