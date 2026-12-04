import type { PortfolioSource, PortfolioSourceState } from '@/shared/investments'
import type { LoadStatus } from '@/shared/lib/async'

export interface CombinedSources {
  subscribe: (listener: () => void) => () => void
  /** Estados de todas las fuentes; misma referencia mientras ninguna cambie. */
  getSnapshot: () => readonly PortfolioSourceState[]
}

/**
 * Une varias fuentes en una sola suscripción compatible con useSyncExternalStore.
 * El snapshot se cachea: solo se crea un arreglo nuevo si alguna fuente cambió.
 */
export function combineSources(sources: readonly PortfolioSource[]): CombinedSources {
  let cache: readonly PortfolioSourceState[] = sources.map((s) => s.getState())
  return {
    subscribe: (listener) => {
      const unsubscribers = sources.map((s) => s.subscribe(listener))
      return () => {
        unsubscribers.forEach((unsubscribe) => {
          unsubscribe()
        })
      }
    },
    getSnapshot: () => {
      const next = sources.map((s) => s.getState())
      if (next.some((state, i) => state !== cache[i])) cache = next
      return cache
    },
  }
}

/** Estado agregado: error si alguna falla, listo si todas están listas. */
export function combinedStatus(states: readonly { status: LoadStatus }[]): LoadStatus {
  if (states.some((s) => s.status === 'error')) return 'error'
  if (states.every((s) => s.status === 'ready')) return 'ready'
  return 'loading'
}
