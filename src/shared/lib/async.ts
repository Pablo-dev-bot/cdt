/** Estado de carga de un recurso remoto o local. */
export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

/**
 * Evita cargas duplicadas: si ya hay una en curso, devuelve la misma promesa.
 * @example const load = dedupe(() => repo.list())
 */
export function dedupe<T>(fn: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | null = null
  return () => {
    pending ??= fn().finally(() => {
      pending = null
    })
    return pending
  }
}
