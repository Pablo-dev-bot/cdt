import { describe, expect, it, vi } from 'vitest'
import { StorageError } from '../errors'
import { lazyStorage } from '../lazyStorage'
import { createMemoryKeyValueStore } from '../local/keyValueStore'
import { createLocalStorage } from '../local/localStorageProvider'
import {
  bankFromRow,
  bankToRow,
  cdtFromRow,
  cdtToRow,
  fromDbError,
  pctToRate,
  rateToPct,
  settingsFromRow,
  type CdtRow,
} from '../sql/rows'

const ts = { user_id: 'u', created_at: '2026-12-04T00:00:00Z', updated_at: '2026-12-04T00:00:00Z' }

const cdtRow: CdtRow = {
  ...ts,
  id: 'c1',
  bank_id: 'b1',
  monto_invertido: '1000000',
  tasa_ea: '10.5000',
  plazo_dias: 180,
  fecha_apertura: '2026-01-01',
  fecha_vencimiento: '2026-06-30',
  periodicidad_pago: 'al_vencimiento',
  base_dias: 360,
  estado: 'activo',
  renovacion_automatica: false,
  renovado_desde: null,
  notas: null,
}

describe('conversión de tasas (porcentaje en la base, fracción en el dominio)', () => {
  it('sin ruido de coma flotante', () => {
    expect(pctToRate(10.5)).toBe(0.105)
    expect(pctToRate('12.3750')).toBe(0.12375)
    expect(rateToPct(0.105)).toBe(10.5)
    expect(rateToPct(0.12375)).toBe(12.375)
  })
})

describe('filas ↔ dominio', () => {
  it('CDT: acepta numéricos como texto (numeric/bigint de Postgres) e ida y vuelta', () => {
    const cdt = cdtFromRow(cdtRow)
    expect(cdt).toEqual({
      id: 'c1',
      bankId: 'b1',
      montoInvertido: 1_000_000,
      tasaEA: 0.105,
      plazoDias: 180,
      fechaApertura: '2026-01-01',
      fechaVencimiento: '2026-06-30',
      periodicidadPago: 'al_vencimiento',
      baseDias: 360,
      estado: 'activo',
      renovacionAutomatica: false,
    })
    expect(cdtToRow(cdt)).toMatchObject({ tasa_ea: 10.5, monto_invertido: 1_000_000, notas: null })
  })

  it('banco y ajustes', () => {
    const bank = bankFromRow({
      ...ts,
      id: 'b1',
      nombre: 'Banco',
      color: '#257de0',
      tasa_ea: 9.5,
      fecha_actualizacion_tasa: '2026-12-01',
      monto_minimo: '500000',
      plazos_disponibles: [90, 180],
    })
    expect(bank).toMatchObject({ tasaEA: 0.095, montoMinimo: 500_000 })
    expect(bankToRow(bank).tasa_ea).toBe(9.5)
    expect(
      settingsFromRow({
        user_id: 'u',
        updated_at: '',
        inflacion_anual: '5.2000',
        aporte_mensual: 1_000_000,
        meta_ahorro: '50000000',
      }),
    ).toEqual({ inflacionAnual: 0.052, aporteMensual: 1_000_000, metaAhorro: 50_000_000 })
  })

  it('una fila con formato inesperado se reporta como "corrupt"', () => {
    expect(() => cdtFromRow({ ...cdtRow, estado: 'raro' })).toThrow(StorageError)
  })
})

describe('fromDbError', () => {
  const codeOf = (code: string) => fromDbError({ code, message: 'x' }).code

  it('traduce códigos de PostgreSQL/PostgREST', () => {
    expect(codeOf('PGRST116')).toBe('not_found')
    // Tabla inexistente = migración sin aplicar.
    expect(codeOf('PGRST205')).toBe('not_configured')
    expect(codeOf('42P01')).toBe('not_configured')
    expect(codeOf('42501')).toBe('unauthorized')
    expect(codeOf('PGRST301')).toBe('unauthorized')
    expect(codeOf('23001')).toBe('conflict')
    expect(codeOf('23505')).toBe('conflict')
    expect(codeOf('23514')).toBe('invalid_data')
    expect(codeOf('22P02')).toBe('invalid_data')
    expect(codeOf('')).toBe('unavailable')
  })

  it('los errores de red son reintentables', () => {
    expect(fromDbError({ message: 'TypeError: Failed to fetch' }).retryable).toBe(true)
  })

  it('permite dar significado según la operación', () => {
    const especial = new StorageError('invalid_data', 'banco inexistente')
    expect(fromDbError({ code: '23503', message: 'fk' }, { '23503': especial })).toBe(especial)
  })
})

describe('lazyStorage', () => {
  it('carga la implementación una sola vez, en la primera operación', async () => {
    const real = createLocalStorage({ store: createMemoryKeyValueStore() })
    const load = vi.fn(() => Promise.resolve(real))
    const storage = lazyStorage('supabase', load)
    expect(load).not.toHaveBeenCalled()
    expect(await storage.banks.list()).toEqual([])
    expect(await storage.cdts.list()).toEqual([])
    expect(load).toHaveBeenCalledOnce()
    expect(storage.provider).toBe('supabase')
  })

  it('si la carga falla, rechaza con StorageError y reintenta en la siguiente operación', async () => {
    const real = createLocalStorage({ store: createMemoryKeyValueStore() })
    let fallar = true
    const load = vi.fn(() =>
      fallar
        ? Promise.reject(new StorageError('not_configured', 'faltan variables'))
        : Promise.resolve(real),
    )
    const storage = lazyStorage('supabase', load)
    await expect(storage.settings.get()).rejects.toMatchObject({ code: 'not_configured' })
    fallar = false
    await expect(storage.settings.get()).resolves.toBeDefined()
    expect(load).toHaveBeenCalledTimes(2)
  })
})
