import { describe, expect, it } from 'vitest'
import { backupSchema, bankSchema, cdtSchema, settingsSchema } from './index'

const bank = {
  id: 'b1',
  nombre: 'Banco',
  color: '#123abc',
  tasaEA: 0.1,
  fechaActualizacionTasa: '2026-12-01',
  montoMinimo: 0,
  plazosDisponibles: [90],
}

const cdt = {
  id: 'c1',
  bankId: 'b1',
  montoInvertido: 1_000_000,
  tasaEA: 0.1,
  plazoDias: 180,
  fechaApertura: '2026-01-01',
  fechaVencimiento: '2026-06-30',
  periodicidadPago: 'mensual',
  baseDias: 360,
  estado: 'activo',
  renovacionAutomatica: false,
}

const settings = { inflacionAnual: 0.05, aporteMensual: 0, metaAhorro: 0 }

describe('esquemas de entidades', () => {
  it('aceptan datos válidos', () => {
    expect(bankSchema.parse(bank)).toEqual(bank)
    expect(cdtSchema.parse(cdt)).toEqual(cdt)
    expect(settingsSchema.parse(settings)).toEqual(settings)
  })

  it('rechazan pesos con decimales, tasas en porcentaje y fechas imposibles', () => {
    expect(cdtSchema.safeParse({ ...cdt, montoInvertido: 1000.5 }).success).toBe(false)
    expect(cdtSchema.safeParse({ ...cdt, tasaEA: 10 }).success).toBe(false)
    expect(cdtSchema.safeParse({ ...cdt, fechaApertura: '2026-02-30' }).success).toBe(false)
    expect(cdtSchema.safeParse({ ...cdt, baseDias: 300 }).success).toBe(false)
    expect(bankSchema.safeParse({ ...bank, color: 'red' }).success).toBe(false)
  })
})

describe('backupSchema', () => {
  const backup = {
    app: 'invens-cdt',
    version: 1,
    exportadoEn: '2026-12-04T15:00:00.000Z',
    banks: [bank],
    cdts: [cdt],
    settings,
  }

  it('acepta un respaldo válido', () => {
    expect(backupSchema.safeParse(backup).success).toBe(true)
  })

  it('rechaza otra app, otra versión, ids duplicados y bancos inexistentes', () => {
    expect(backupSchema.safeParse({ ...backup, app: 'otra' }).success).toBe(false)
    expect(backupSchema.safeParse({ ...backup, version: 2 }).success).toBe(false)
    expect(backupSchema.safeParse({ ...backup, cdts: [cdt, cdt] }).success).toBe(false)
    expect(backupSchema.safeParse({ ...backup, banks: [] }).success).toBe(false)
  })
})
