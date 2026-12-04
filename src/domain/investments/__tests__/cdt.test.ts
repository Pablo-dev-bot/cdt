import { describe, expect, it } from 'vitest'
import type { Cdt, CdtDraft } from '@/domain/finance'
import { cdtInvestmentType, validarCdt } from '../cdt'

const draft: CdtDraft = {
  bankId: 'bank-a',
  montoInvertido: 1_000_000,
  tasaEA: 0.1,
  plazoDias: 180,
  fechaApertura: '2026-01-01',
  periodicidadPago: 'al_vencimiento',
  baseDias: 360,
  renovacionAutomatica: false,
}

const cdt: Cdt = { ...draft, id: 'c1', fechaVencimiento: '2026-06-30', estado: 'activo' }

describe('validarCdt', () => {
  it('acepta un CDT válido', () => {
    expect(validarCdt(draft)).toEqual([])
  })

  it('reporta todos los campos inválidos con códigos', () => {
    const errores = validarCdt({
      ...draft,
      bankId: ' ',
      montoInvertido: 1_000.5,
      tasaEA: 0,
      plazoDias: 0,
      fechaApertura: '2026-02-30',
    })
    expect(errores).toEqual([
      { campo: 'bankId', codigo: 'requerido' },
      { campo: 'montoInvertido', codigo: 'monto_invalido' },
      { campo: 'tasaEA', codigo: 'tasa_fuera_de_rango' },
      { campo: 'plazoDias', codigo: 'plazo_invalido' },
      { campo: 'fechaApertura', codigo: 'fecha_invalida' },
    ])
  })

  it('rechaza tasas mayores a 100 % (probable error de digitación: 10 en vez de 0,10)', () => {
    expect(validarCdt({ ...draft, tasaEA: 10 })).toEqual([
      { campo: 'tasaEA', codigo: 'tasa_fuera_de_rango' },
    ])
  })

  it('rechaza periodicidad mayor que el plazo', () => {
    expect(validarCdt({ ...draft, plazoDias: 90, periodicidadPago: 'semestral' })).toEqual([
      { campo: 'periodicidadPago', codigo: 'periodicidad_mayor_que_plazo' },
    ])
  })
})

describe('cdtInvestmentType (contrato InvestmentType)', () => {
  it('calcula rendimiento y devengado', () => {
    expect(cdtInvestmentType.calcularRendimiento(cdt)).toEqual({
      bruto: 48_809,
      retencion: 1_952,
      neto: 46_857,
    })
    expect(cdtInvestmentType.calcularDevengado(cdt, '2026-03-02')).toEqual({
      bruto: 16_012,
      retencion: 640,
      neto: 15_372,
    })
  })

  it('validar devuelve el borrador normalizado o los errores', () => {
    const ok = cdtInvestmentType.validar({ ...draft, notas: '  ' })
    expect(ok).toEqual({ ok: true, valor: { ...draft, notas: undefined } })
    const ko = cdtInvestmentType.validar({ ...draft, montoInvertido: -1 })
    expect(ko.ok).toBe(false)
  })

  it('resumir produce la Posicion común del portafolio', () => {
    expect(cdtInvestmentType.resumir(cdt, '2026-03-02')).toEqual({
      id: 'c1',
      tipo: 'cdt',
      institucionId: 'bank-a',
      capital: 1_000_000,
      tasaEA: 0.1,
      fechaInicio: '2026-01-01',
      fechaVencimiento: '2026-06-30',
      activo: true,
      rendimiento: { bruto: 48_809, retencion: 1_952, neto: 46_857 },
      devengado: { bruto: 16_012, retencion: 640, neto: 15_372 },
    })
    expect(cdtInvestmentType.resumir({ ...cdt, estado: 'renovado' }, '2026-03-02').activo).toBe(
      false,
    )
  })
})
