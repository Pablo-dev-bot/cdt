import { describe, expect, it } from 'vitest'
import {
  formatPesosInput,
  parseEntero,
  parseListaEnteros,
  parsePesos,
  parsePorcentaje,
  porcentajeInput,
} from './parse'

describe('parsePesos', () => {
  it('acepta separadores de miles y signo pesos', () => {
    expect(parsePesos('1.250.000')).toBe(1_250_000)
    expect(parsePesos('$ 1250000')).toBe(1_250_000)
    expect(parsePesos('0')).toBe(0)
  })

  it('rechaza decimales, negativos y texto', () => {
    expect(parsePesos('12,5')).toBeNull()
    expect(parsePesos('-100')).toBeNull()
    expect(parsePesos('')).toBeNull()
    expect(parsePesos('abc')).toBeNull()
  })
})

describe('formatPesosInput', () => {
  it('agrega puntos de miles y descarta lo que no es dígito', () => {
    expect(formatPesosInput('1250000')).toBe('1.250.000')
    expect(formatPesosInput('1.250.0001')).toBe('12.500.001')
    expect(formatPesosInput('00012a3')).toBe('123')
    expect(formatPesosInput('')).toBe('')
  })
})

describe('porcentajes', () => {
  it('convierte coma o punto decimal a fracción sin ruido de coma flotante', () => {
    expect(parsePorcentaje('10,5')).toBe(0.105)
    expect(parsePorcentaje('12.25')).toBe(0.1225)
    expect(parsePorcentaje('10 %')).toBe(0.1)
    expect(parsePorcentaje('-1,2')).toBe(-0.012)
    expect(parsePorcentaje('10,')).toBeNull()
    expect(parsePorcentaje('diez')).toBeNull()
  })

  it('y de vuelta a texto editable', () => {
    expect(porcentajeInput(0.105)).toBe('10,5')
    expect(porcentajeInput(0.1)).toBe('10')
    expect(porcentajeInput(0.123456)).toBe('12,3456')
  })
})

describe('enteros', () => {
  it('parseEntero', () => {
    expect(parseEntero(' 180 ')).toBe(180)
    expect(parseEntero('18.5')).toBeNull()
  })

  it('parseListaEnteros ordena y quita duplicados', () => {
    expect(parseListaEnteros('180, 90 360;90')).toEqual([90, 180, 360])
    expect(parseListaEnteros('')).toEqual([])
    expect(parseListaEnteros('90, x')).toBeNull()
  })
})
