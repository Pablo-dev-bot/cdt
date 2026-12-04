import { describe, expect, it, vi } from 'vitest'
import type { CdtDraft } from '@/domain/finance'
import {
  createLocalStorage,
  createMemoryKeyValueStore,
  StorageError,
  type CdtRepository,
} from '@/infrastructure/storage'
import { createCdtStore } from './cdtStore'

async function setup() {
  let n = 0
  const storage = createLocalStorage({
    store: createMemoryKeyValueStore(),
    generateId: () => `id-${++n}`,
  })
  const bank = await storage.banks.create({
    nombre: 'Banco',
    color: '#047857',
    tasaEA: 0.1,
    fechaActualizacionTasa: '2026-12-01',
    montoMinimo: 0,
    plazosDisponibles: [180],
  })
  const draft: CdtDraft = {
    bankId: bank.id,
    montoInvertido: 1_000_000,
    tasaEA: 0.1,
    plazoDias: 180,
    fechaApertura: '2026-01-01',
    periodicidadPago: 'al_vencimiento',
    baseDias: 360,
    renovacionAutomatica: false,
  }
  return { storage, draft, store: createCdtStore(() => storage.cdts) }
}

describe('cdtStore', () => {
  it('carga una vez y marca el estado', async () => {
    const { storage, store } = await setup()
    const list = vi.spyOn(storage.cdts, 'list')
    expect(store.getState().status).toBe('idle')
    await Promise.all([store.getState().load(), store.getState().load()])
    await store.getState().load()
    expect(list).toHaveBeenCalledTimes(1)
    expect(store.getState().status).toBe('ready')
    await store.getState().load({ force: true })
    expect(list).toHaveBeenCalledTimes(2)
  })

  it('crea, actualiza, cancela y elimina reflejando el estado', async () => {
    const { store, draft } = await setup()
    await store.getState().load()
    const cdt = await store.getState().create(draft)
    expect(store.getState().items).toEqual([cdt])

    await store.getState().update(cdt.id, { ...draft, plazoDias: 90 })
    expect(store.getState().items[0]?.fechaVencimiento).toBe('2026-04-01')

    await store.getState().cancel(cdt.id)
    expect(store.getState().items[0]?.estado).toBe('cancelado')

    await store.getState().remove(cdt.id)
    expect(store.getState().items).toEqual([])
  })

  it('renueva: el anterior queda renovado y el nuevo aparece primero', async () => {
    const { store, draft } = await setup()
    const cdt = await store.getState().create(draft)
    const { nuevo } = await store.getState().renew(cdt.id, {})
    expect(store.getState().items.map((c) => [c.id, c.estado])).toEqual([
      [nuevo.id, 'activo'],
      [cdt.id, 'renovado'],
    ])
  })

  it('las mutaciones lanzan StorageError y no alteran la lista', async () => {
    const { store, draft } = await setup()
    await store.getState().load()
    await expect(store.getState().create({ ...draft, montoInvertido: 0 })).rejects.toBeInstanceOf(
      StorageError,
    )
    expect(store.getState().items).toEqual([])
  })

  it('un error de carga queda en el estado y se puede reintentar', async () => {
    let falla = true
    const { storage } = await setup()
    const repo: CdtRepository = {
      ...storage.cdts,
      list: () => (falla ? Promise.reject(new Error('sin conexión')) : storage.cdts.list()),
    }
    const store = createCdtStore(() => repo)
    await store.getState().load()
    expect(store.getState()).toMatchObject({ status: 'error', error: { code: 'unavailable' } })

    falla = false
    await store.getState().load()
    expect(store.getState()).toMatchObject({ status: 'ready', error: null })
  })

  it('un proveedor sin configurar se reporta como error de carga, no como excepción', async () => {
    const store = createCdtStore(() => {
      throw new StorageError('not_configured', 'sin configurar')
    })
    await store.getState().load()
    expect(store.getState().error?.code).toBe('not_configured')
  })
})
