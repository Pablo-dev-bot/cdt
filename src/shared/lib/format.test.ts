import { describe, expect, it } from 'vitest'
import {
  formatFecha,
  formatMes,
  formatPesos,
  formatPesosCompacto,
  formatPorcentaje,
  formatTasaEA,
} from './format'

describe('formato es-CO', () => {
  it('pesos: $1.250.000', () => {
    expect(formatPesos(1_250_000)).toBe('$1.250.000')
    expect(formatPesos(1_250)).toBe('$1.250')
    expect(formatPesos(0)).toBe('$0')
    expect(formatPesos(-5_000)).toBe('-$5.000')
  })

  it('tasas: 12,50% E.A.', () => {
    expect(formatTasaEA(0.125)).toBe('12,50% E.A.')
    expect(formatPorcentaje(0.0956896851, { sufijo: 'NMV' })).toBe('9,57% NMV')
    expect(formatPorcentaje(-0.00952, { decimales: 1 })).toBe('-1,0%')
  })

  it('fechas: 4 dic 2026', () => {
    expect(formatFecha('2026-12-04')).toBe('4 dic 2026')
    expect(formatMes('2027-01')).toBe('ene 2027')
  })

  it('pesos compactos para ejes: $950 mil · $12,5 M', () => {
    expect(formatPesosCompacto(950_000)).toBe('$950 mil')
    expect(formatPesosCompacto(12_500_000)).toBe('$12,5 M')
    expect(formatPesosCompacto(2_300_000_000)).toBe('$2.300 M')
    expect(formatPesosCompacto(500)).toBe('$500')
  })
})
