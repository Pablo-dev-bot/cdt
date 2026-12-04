import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'
import { SETTINGS_POR_DEFECTO, type Settings } from '@/domain/finance'
import {
  getStorage,
  toStorageError,
  type SettingsRepository,
  type StorageError,
} from '@/infrastructure/storage'
import { dedupe, type LoadStatus } from '@/shared/lib/async'

export interface SettingsStoreState {
  /** Valores por defecto hasta que termina la carga. */
  settings: Settings
  status: LoadStatus
  error: StorageError | null
  load: (options?: { force?: boolean }) => Promise<void>
  save: (settings: Settings) => Promise<Settings>
}

export function createSettingsStore(
  getRepo: () => SettingsRepository,
): StoreApi<SettingsStoreState> {
  return createStore<SettingsStoreState>()((set, get) => {
    const fetch = dedupe(async () => {
      set({ status: 'loading', error: null })
      try {
        set({ settings: await getRepo().get(), status: 'ready' })
      } catch (error) {
        set({ status: 'error', error: toStorageError(error) })
      }
    })

    return {
      settings: { ...SETTINGS_POR_DEFECTO },
      status: 'idle',
      error: null,
      load: async ({ force = false } = {}) => {
        if (!force && get().status === 'ready') return
        await fetch()
      },
      save: async (settings) => {
        try {
          const saved = await getRepo().save(settings)
          set({ settings: saved })
          return saved
        } catch (error) {
          throw toStorageError(error)
        }
      },
    }
  })
}

export const settingsStore = createSettingsStore(() => getStorage().settings)

export function useSettingsStore<T>(selector: (state: SettingsStoreState) => T): T {
  return useStore(settingsStore, selector)
}
