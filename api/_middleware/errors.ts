import type { ContentfulStatusCode } from 'hono/utils/http-status'
import { StorageError, type StorageErrorCode } from '../../src/infrastructure/storage/errors'

/** Código de error de la API → estado HTTP. */
export const STATUS: Record<StorageErrorCode, ContentfulStatusCode> = {
  not_found: 404,
  conflict: 409,
  invalid_data: 422,
  corrupt: 500,
  quota: 507,
  unavailable: 503,
  unauthorized: 401,
  not_configured: 503,
}

/** Cuerpo de error de la API v1: `{ error: { code, message, details } }`. */
export interface ApiErrorBody {
  error: { code: StorageErrorCode; message: string; details: string[] }
}

export function errorResponse(error: StorageError): Response {
  const body: ApiErrorBody = {
    error: { code: error.code, message: error.message, details: [...error.details] },
  }
  return Response.json(body, { status: STATUS[error.code] })
}

/** Cualquier error → StorageError; los inesperados no filtran detalles internos. */
export function toApiError(error: unknown): StorageError {
  if (error instanceof StorageError) return error
  console.error('Error inesperado en la API', error)
  return new StorageError('unavailable', 'Error interno del servidor')
}
