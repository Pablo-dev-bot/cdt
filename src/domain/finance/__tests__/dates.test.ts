import { describe, expect, it } from 'vitest'
import { addDaysIso, diffDays, esIsoDateValida, parseIsoDate, toIsoDate } from '../dates'

describe('fechas ISO', () => {
  it('parse y formato son inversos', () => {
    expect(toIsoDate(parseIsoDate('2026-12-04'))).toBe('2026-12-04')
  })

  it('rechaza fechas inválidas', () => {
    expect(() => parseIsoDate('2026-13-01')).toThrow(RangeError)
    expect(() => parseIsoDate('04/12/2026')).toThrow(RangeError)
    expect(esIsoDateValida('2026-02-30')).toBe(false)
    expect(esIsoDateValida('2028-02-29')).toBe(true)
  })

  it('suma y resta días de calendario', () => {
    expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01')
    expect(diffDays('2026-01-01', '2026-12-31')).toBe(364)
    expect(diffDays('2026-12-31', '2026-01-01')).toBe(-364)
  })

  it('no se desfasa con el cambio de horario', () => {
    // Fechas alrededor de cambios de horario en otros países.
    expect(diffDays('2026-03-07', '2026-03-09')).toBe(2)
    expect(diffDays('2026-10-31', '2026-11-02')).toBe(2)
  })
})
