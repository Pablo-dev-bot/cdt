import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'
import type { Cdt, CdtDraft, OpcionesRenovacion, ResultadoRenovacion } from '@/domain/finance'
import {
  getStorage,
  StorageError,
  toStorageError,
  type CdtRepository,
} from '@/infrastructure/storage'
import { dedupe, type LoadStatus } from '@/shared/lib/async'

export interface CdtStoreState {
  items: Cdt[]
  status: LoadStatus
  error: StorageError | null
  /** Carga la lista. Sin `force`, no recarga si ya está lista. */
  load: (options?: { force?: boolean }) => Promise<void>
  create: (draft: CdtDraft) => Promise<Cdt>
  update: (id: string, draft: CdtDraft) => Promise<Cdt>
  remove: (id: string) => Promise<void>
  renew: (id: string, opciones: Omit<OpcionesRenovacion, 'nuevoId'>) => Promise<ResultadoRenovacion>
  cancel: (id: string) => Promise<Cdt>
}

/** Convierte un CDT guardado en el borrador editable equivalente. */
export function cdtToDraft(cdt: Cdt): CdtDraft {
  const { id, fechaVencimiento, ...draft } = cdt
  return draft
}

/**
 * Store de CDT. Recibe el repositorio de forma perezosa para que un error de
 * configuración aparezca como estado de error (con reintento) y no rompa el arranque.
 * Las mutaciones lanzan `StorageError`; quien las llama muestra el mensaje.
 */
export function createCdtStore(getRepo: () => CdtRepository): StoreApi<CdtStoreState> {
  return createStore<CdtStoreState>()((set, get) => {
    const fetchAll = dedupe(async () => {
      set({ status: 'loading', error: null })
      try {
        set({ items: await getRepo().list(), status: 'ready' })
      } catch (error) {
        set({ status: 'error', error: toStorageError(error) })
      }
    })

    async function run<T>(fn: (repo: CdtRepository) => Promise<T>): Promise<T> {
      try {
        return await fn(getRepo())
      } catch (error) {
        throw toStorageError(error)
      }
    }

    const replace = (cdt: Cdt) => {
      set({ items: get().items.map((c) => (c.id === cdt.id ? cdt : c)) })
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
        const cdt = await run((repo) => repo.create(draft))
        set({ items: [cdt, ...get().items] })
        return cdt
      },
      update: async (id, draft) => {
        const cdt = await run((repo) => repo.update(id, draft))
        replace(cdt)
        return cdt
      },
      remove: async (id) => {
        await run((repo) => repo.remove(id))
        set({ items: get().items.filter((c) => c.id !== id) })
      },
      renew: async (id, opciones) => {
        const result = await run((repo) => repo.renew(id, opciones))
        replace(result.anterior)
        set({ items: [result.nuevo, ...get().items] })
        return result
      },
      cancel: async (id) => {
        const actual = get().items.find((c) => c.id === id)
        if (!actual) throw new StorageError('not_found', `CDT no encontrado: ${id}`)
        return get().update(id, { ...cdtToDraft(actual), estado: 'cancelado' })
      },
    }
  })
}

/** Instancia de la app, conectada al proveedor configurado. */
export const cdtStore = createCdtStore(() => getStorage().cdts)

export function useCdtStore<T>(selector: (state: CdtStoreState) => T): T {
  return useStore(cdtStore, selector)
}
