import { describe, expect, it } from 'vitest'
import { niceCeil, yearTicks } from './ticks'

describe('ejes', () => {
  it('niceCeil redondea al siguiente número limpio', () => {
    expect(niceCeil(105_699_759)).toBe(120_000_000)
    expect(niceCeil(18_611_691)).toBe(20_000_000)
    expect(niceCeil(50_000_000)).toBe(50_000_000)
    expect(niceCeil(0)).toBe(0)
  })

  it('yearTicks: cada año hasta 10; cada 5 después', () => {
    expect(yearTicks(60)).toEqual([0, 12, 24, 36, 48, 60])
    expect(yearTicks(240)).toEqual([0, 60, 120, 180, 240])
  })
})
