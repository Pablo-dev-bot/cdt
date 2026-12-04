import type { DbProvider } from '@/shared/config'
import { toStorageError } from './errors'
import type { AppStorage } from './repositories'

type Repo = Record<string, (...args: never[]) => Promise<unknown>>

/** Repositorio cuyos métodos esperan a que se cargue la implementación real. */
function lazyRepo<T extends object>(get: () => Promise<T>): T {
  return new Proxy({} as T, {
    get: (_target, method) => {
      return async (...args: unknown[]) => {
        const repo = (await get()) as unknown as Repo
        const fn = repo[String(method)] as ((...a: unknown[]) => Promise<unknown>) | undefined
        if (!fn) throw new Error(`Método de repositorio inexistente: ${String(method)}`)
        return fn(...args)
      }
    },
  })
}

/**
 * AppStorage que descarga su implementación (p. ej. supabase-js) recién en la
 * primera operación. Así el modo local no paga ese peso. Si la carga falla
 * (variables faltantes, sin red), cada operación rechaza con StorageError y la
 * UI muestra "Reintentar"; un reintento vuelve a intentar la carga.
 */
export function lazyStorage(provider: DbProvider, load: () => Promise<AppStorage>): AppStorage {
  let pending: Promise<AppStorage> | null = null
  const get = () => {
    pending ??= load().catch((error: unknown) => {
      pending = null
      throw toStorageError(error)
    })
    return pending
  }
  return {
    provider,
    banks: lazyRepo(() => get().then((s) => s.banks)),
    cdts: lazyRepo(() => get().then((s) => s.cdts)),
    settings: lazyRepo(() => get().then((s) => s.settings)),
    data: lazyRepo(() => get().then((s) => s.data)),
  }
}
