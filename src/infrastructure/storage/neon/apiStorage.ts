import { z } from 'zod'
import type { Bank, Cdt, ResultadoRenovacion, Settings } from '@/domain/finance'
import { backupSchema, bankSchema, cdtSchema, settingsSchema } from '@/shared/schemas'
import { StorageError, type StorageErrorCode } from '../errors'
import type { AppStorage, ImportResult } from '../repositories'

export interface ApiStorageOptions {
  /** Base de la API, p. ej. "/api/v1". */
  baseUrl: string
  /** Token de sesión (Clerk) para `Authorization: Bearer`. */
  getToken: () => Promise<string | null>
  fetchFn?: typeof fetch
}

const CODES: readonly StorageErrorCode[] = [
  'not_found',
  'conflict',
  'invalid_data',
  'corrupt',
  'quota',
  'unavailable',
  'unauthorized',
  'not_configured',
]

const errorBody = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.string()).optional(),
  }),
})

const importResult = z.object({
  banks: z.number(),
  cdts: z.number(),
}) satisfies z.ZodType<ImportResult>
const renewResult = z.object({
  anterior: cdtSchema,
  nuevo: cdtSchema,
}) satisfies z.ZodType<ResultadoRenovacion>

function codeForStatus(status: number): StorageErrorCode {
  if (status === 401 || status === 403) return 'unauthorized'
  if (status === 404) return 'not_found'
  if (status === 409) return 'conflict'
  if (status === 400 || status === 422) return 'invalid_data'
  return 'unavailable'
}

/**
 * Proveedor Neon del lado del navegador: habla con la API REST /api/v1 (que
 * corre en Vercel y es la única que conoce DATABASE_URL). Mismo contrato que
 * los demás proveedores; valida cada respuesta con Zod.
 */
export function createApiStorage({
  baseUrl,
  getToken,
  fetchFn = (...args) => fetch(...args),
}: ApiStorageOptions): AppStorage {
  const base = baseUrl.replace(/\/+$/, '')

  async function request(method: string, path: string, body?: unknown): Promise<unknown> {
    const token = await getToken()
    if (!token) throw new StorageError('unauthorized', 'No hay una sesión activa')
    let response: Response
    try {
      response = await fetchFn(`${base}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      })
    } catch (cause) {
      throw new StorageError('unavailable', 'No se pudo conectar con la API', { cause })
    }
    if (response.status === 204) return null
    const json: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      const parsed = errorBody.safeParse(json)
      const code = parsed.success
        ? (CODES.find((c) => c === parsed.data.error.code) ?? codeForStatus(response.status))
        : codeForStatus(response.status)
      throw new StorageError(
        code,
        parsed.success ? parsed.data.error.message : response.statusText,
        {
          details: parsed.success ? (parsed.data.error.details ?? []) : [],
        },
      )
    }
    return json
  }

  function parse<T>(schema: z.ZodType<T>, value: unknown): T {
    const parsed = schema.safeParse(value)
    if (!parsed.success) throw new StorageError('corrupt', 'Respuesta de la API inesperada')
    return parsed.data
  }

  /** GET de un recurso: un 404 significa "no existe" (null), no un error. */
  async function getOrNull<T>(schema: z.ZodType<T>, path: string): Promise<T | null> {
    try {
      return parse(schema, await request('GET', path))
    } catch (error) {
      if (error instanceof StorageError && error.code === 'not_found') return null
      throw error
    }
  }

  const id = (value: string) => encodeURIComponent(value)

  return {
    provider: 'neon',
    banks: {
      list: async (): Promise<Bank[]> => parse(z.array(bankSchema), await request('GET', '/banks')),
      get: (bankId) => getOrNull(bankSchema, `/banks/${id(bankId)}`),
      create: async (draft) => parse(bankSchema, await request('POST', '/banks', draft)),
      update: async (bankId, draft) =>
        parse(bankSchema, await request('PUT', `/banks/${id(bankId)}`, draft)),
      remove: async (bankId) => {
        await request('DELETE', `/banks/${id(bankId)}`)
      },
    },
    cdts: {
      list: async (filter = {}): Promise<Cdt[]> => {
        const query = new URLSearchParams()
        if (filter.bankId !== undefined) query.set('bankId', filter.bankId)
        if (filter.estado !== undefined) query.set('estado', filter.estado)
        const qs = query.toString()
        return parse(z.array(cdtSchema), await request('GET', `/cdts${qs ? `?${qs}` : ''}`))
      },
      get: (cdtId) => getOrNull(cdtSchema, `/cdts/${id(cdtId)}`),
      create: async (draft) => parse(cdtSchema, await request('POST', '/cdts', draft)),
      update: async (cdtId, draft) =>
        parse(cdtSchema, await request('PUT', `/cdts/${id(cdtId)}`, draft)),
      remove: async (cdtId) => {
        await request('DELETE', `/cdts/${id(cdtId)}`)
      },
      renew: async (cdtId, opciones) =>
        parse(renewResult, await request('POST', `/cdts/${id(cdtId)}/renovar`, opciones)),
    },
    settings: {
      get: async (): Promise<Settings> => parse(settingsSchema, await request('GET', '/settings')),
      save: async (settings) => parse(settingsSchema, await request('PUT', '/settings', settings)),
    },
    data: {
      exportAll: async () => parse(backupSchema, await request('GET', '/data/export')),
      importAll: async (backup) =>
        parse(importResult, await request('POST', '/data/import', backup)),
      merge: async (data) => parse(importResult, await request('POST', '/data/merge', data)),
      clear: async () => {
        await request('DELETE', '/data')
      },
    },
  }
}
