/** Subconjunto de la Web Storage API que usa el proveedor local. */
export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** Almacén en memoria con la misma interfaz (pruebas y navegadores sin localStorage). */
export function createMemoryKeyValueStore(initial: Record<string, string> = {}): KeyValueStore {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
    removeItem: (key) => {
      data.delete(key)
    },
  }
}

/**
 * localStorage del navegador, o memoria si está bloqueado (p. ej. cookies
 * deshabilitadas o algunos modos privados). Acceder a `window.localStorage`
 * puede lanzar, por eso se prueba dentro de try/catch.
 */
export function browserKeyValueStore(): { store: KeyValueStore; persistent: boolean } {
  try {
    const probeKey = 'invens-cdt:probe'
    window.localStorage.setItem(probeKey, '1')
    window.localStorage.removeItem(probeKey)
    return { store: window.localStorage, persistent: true }
  } catch {
    return { store: createMemoryKeyValueStore(), persistent: false }
  }
}
