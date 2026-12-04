/**
 * Códigos de error de almacenamiento. La UI los traduce y decide si ofrece
 * "Reintentar" (`retryable`).
 */
export type StorageErrorCode =
  | 'not_found' // la entidad no existe
  | 'conflict' // p. ej. borrar un banco con CDT asociados
  | 'invalid_data' // datos que no cumplen el esquema o las reglas de negocio
  | 'corrupt' // lo guardado no se puede leer
  | 'quota' // sin espacio en el navegador
  | 'unavailable' // red, servidor dormido, localStorage bloqueado
  | 'unauthorized' // sesión vencida (proveedores remotos)
  | 'not_configured' // proveedor sin configurar

const RETRYABLE: ReadonlySet<StorageErrorCode> = new Set(['unavailable'])

export class StorageError extends Error {
  readonly code: StorageErrorCode
  /** Detalle técnico opcional (p. ej. rutas de validación de Zod). */
  readonly details: readonly string[]

  constructor(
    code: StorageErrorCode,
    message: string,
    options: { cause?: unknown; details?: readonly string[] } = {},
  ) {
    super(message, { cause: options.cause })
    this.name = 'StorageError'
    this.code = code
    this.details = options.details ?? []
  }

  get retryable(): boolean {
    return RETRYABLE.has(this.code)
  }
}

/** Normaliza cualquier error a StorageError (los desconocidos son 'unavailable'). */
export function toStorageError(error: unknown): StorageError {
  if (error instanceof StorageError) return error
  const message = error instanceof Error ? error.message : String(error)
  return new StorageError('unavailable', message, { cause: error })
}
