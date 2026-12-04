import { describe, expect, it } from 'vitest'
import { accionesCdt, contarCdtsPorBanco, estadoTasaBanco, filtrarCdts } from '../cdtList'
import { makeCdt } from './fixtures'

const hoy = '2026-12-04'
const cdts = [
  makeCdt({
    id: 'a',
    bankId: 'b1',
    montoInvertido: 1_000,
    tasaEA: 0.1,
    fechaApertura: '2026-10-01',
    fechaVencimiento: '2027-03-30',
  }),
  makeCdt({
    id: 'b',
    bankId: 'b2',
    montoInvertido: 5_000,
    tasaEA: 0.12,
    fechaApertura: '2026-11-01',
    fechaVencimiento: '2027-01-15',
  }),
  // activo pero con fecha ya cumplida → cuenta como vencido
  makeCdt({
    id: 'c',
    bankId: 'b1',
    montoInvertido: 3_000,
    tasaEA: 0.09,
    fechaApertura: '2026-05-01',
    fechaVencimiento: '2026-11-01',
  }),
  makeCdt({
    id: 'd',
    montoInvertido: 500,
    bankId: 'b2',
    estado: 'cancelado',
    fechaApertura: '2026-01-01',
    fechaVencimiento: '2026-06-30',
  }),
]

const ids = (list: { id: string }[]) => list.map((c) => c.id)

describe('filtrarCdts', () => {
  it('ordena por cada criterio', () => {
    expect(ids(filtrarCdts(cdts, { orden: 'vencimiento' }, hoy))).toEqual(['d', 'c', 'b', 'a'])
    expect(ids(filtrarCdts(cdts, { orden: 'apertura' }, hoy))).toEqual(['b', 'a', 'c', 'd'])
    expect(ids(filtrarCdts(cdts, { orden: 'monto' }, hoy))).toEqual(['b', 'c', 'a', 'd'])
    expect(ids(filtrarCdts(cdts, { orden: 'tasa' }, hoy))).toEqual(['b', 'a', 'd', 'c'])
  })

  it('filtra por banco y por estado efectivo', () => {
    expect(ids(filtrarCdts(cdts, { bankId: 'b1', orden: 'monto' }, hoy))).toEqual(['c', 'a'])
    expect(ids(filtrarCdts(cdts, { estado: 'activo', orden: 'monto' }, hoy))).toEqual(['b', 'a'])
    expect(ids(filtrarCdts(cdts, { estado: 'vencido', orden: 'monto' }, hoy))).toEqual(['c'])
  })

  it('no modifica la lista original', () => {
    const copia = [...cdts]
    filtrarCdts(cdts, { orden: 'monto' }, hoy)
    expect(cdts).toEqual(copia)
  })
})

describe('accionesCdt', () => {
  it('según el estado', () => {
    expect(accionesCdt({ estado: 'activo' })).toEqual({
      renovar: true,
      cancelar: true,
      editarMonto: true,
    })
    expect(accionesCdt({ estado: 'vencido' })).toEqual({
      renovar: true,
      cancelar: false,
      editarMonto: true,
    })
    expect(accionesCdt({ estado: 'renovado' })).toEqual({
      renovar: false,
      cancelar: false,
      editarMonto: false,
    })
    expect(accionesCdt({ estado: 'cancelado' })).toEqual({
      renovar: false,
      cancelar: false,
      editarMonto: true,
    })
  })
})

describe('bancos', () => {
  it('tasa desactualizada a partir de 31 días', () => {
    expect(estadoTasaBanco({ fechaActualizacionTasa: '2026-11-04' }, hoy)).toEqual({
      dias: 30,
      desactualizada: false,
    })
    expect(estadoTasaBanco({ fechaActualizacionTasa: '2026-11-03' }, hoy)).toEqual({
      dias: 31,
      desactualizada: true,
    })
  })

  it('cuenta CDT por banco', () => {
    expect(contarCdtsPorBanco(cdts)).toEqual(
      new Map([
        ['b1', 2],
        ['b2', 2],
      ]),
    )
  })
})
