import { describe, expect, it, vi } from 'vitest'
import { SETTINGS_POR_DEFECTO } from '@/domain/finance'
import { createLocalStorage, createMemoryKeyValueStore } from '@/infrastructure/storage'
import { createDataActions } from './dataActions'
import { createSettingsStore } from './settingsStore'

function setup() {
  const storage = createLocalStorage({ store: createMemoryKeyValueStore() })
  const reload = vi.fn(() => Promise.resolve())
  return { storage, reload, actions: createDataActions(() => storage.data, reload) }
}

describe('settingsStore', () => {
  it('usa los valores por defecto hasta cargar y guarda cambios', async () => {
    const { storage } = setup()
    const store = createSettingsStore(() => storage.settings)
    expect(store.getState().settings).toEqual(SETTINGS_POR_DEFECTO)
    await store.getState().load()
    const nuevos = { inflacionAnual: 0.06, aporteMensual: 2_000_000, metaAhorro: 100_000_000 }
    await store.getState().save(nuevos)
    expect(store.getState().settings).toEqual(nuevos)
    expect(await storage.settings.get()).toEqual(nuevos)
  })
})

describe('dataActions', () => {
  it('carga los datos de ejemplo y recarga los stores', async () => {
    const { storage, actions, reload } = setup()
    expect(await actions.loadSampleData('2026-12-04')).toEqual({ banks: 3, cdts: 4 })
    expect(await storage.cdts.list()).toHaveLength(4)
    expect(reload).toHaveBeenCalledOnce()
  })

  it('exporta sin recargar e importa reemplazando todo', async () => {
    const { storage, actions, reload } = setup()
    await actions.loadSampleData('2026-12-04')
    const backup = await actions.exportBackup()
    await actions.clearAll()
    expect(await storage.banks.list()).toEqual([])

    expect(await actions.importBackup(JSON.parse(JSON.stringify(backup)))).toEqual({
      banks: 3,
      cdts: 4,
    })
    expect(reload).toHaveBeenCalledTimes(3) // seed, clear, import (no export)
  })

  it('no recarga si la importación falla', async () => {
    const { actions, reload } = setup()
    await expect(actions.importBackup({})).rejects.toMatchObject({ code: 'invalid_data' })
    expect(reload).not.toHaveBeenCalled()
  })
})
