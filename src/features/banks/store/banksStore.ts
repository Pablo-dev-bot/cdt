import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'
import type { Bank } from '@/domain/finance'
import {
  getStorage,
  toStorageError,
  type BankDraft,
  type BankRepository,
  type StorageError,
} from '@/infrastructure/storage'
import { dedupe, type LoadStatus } from '@/shared/lib/async'

export interface BanksStoreState {
  items: Bank[]
  status: LoadStatus
  error: StorageError | null
  load: (options?: { force?: boolean }) => Promise<void>
  create: (draft: BankDraft) => Promise<Bank>
  update: (id: string, draft: BankDraft) => Promise<Bank>
  /** Lanza StorageError 'conflict' si el banco tiene CDT. */
  remove: (id: string) => Promise<void>
}

const byNombre = (a: Bank, b: Bank) => a.nombre.localeCompare(b.nombre, 'es')

export function createBanksStore(getRepo: () => BankRepository): StoreApi<BanksStoreState> {
  return createStore<BanksStoreState>()((set, get) => {
    const fetchAll = dedupe(async () => {
      set({ status: 'loading', error: null })
      try {
        set({ items: (await getRepo().list()).sort(byNombre), status: 'ready' })
      } catch (error) {
        set({ status: 'error', error: toStorageError(error) })
      }
    })

    async function run<T>(fn: (repo: BankRepository) => Promise<T>): Promise<T> {
      try {
        return await fn(getRepo())
      } catch (error) {
        throw toStorageError(error)
      }
    }

    return {
      items: [],
      status: 'idle',
      error: null,
      load: async ({ force = false } = {}) => {
        if (!force && get().status === 'ready') return
        await fetchAll()
      },
      create: async (draft) => {
        const bank = await run((repo) => repo.create(draft))
        set({ items: [...get().items, bank].sort(byNombre) })
        return bank
      },
      update: async (id, draft) => {
        const bank = await run((repo) => repo.update(id, draft))
        set({
          items: get()
            .items.map((b) => (b.id === id ? bank : b))
            .sort(byNombre),
        })
        return bank
      },
      remove: async (id) => {
        await run((repo) => repo.remove(id))
        set({ items: get().items.filter((b) => b.id !== id) })
      },
    }
  })
}

export const banksStore = createBanksStore(() => getStorage().banks)

export function useBanksStore<T>(selector: (state: BanksStoreState) => T): T {
  return useStore(banksStore, selector)
}
