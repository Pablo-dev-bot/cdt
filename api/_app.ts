import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { secureHeaders } from 'hono/secure-headers'
import type { z } from 'zod'
import { StorageError } from '../src/infrastructure/storage/errors'
import type { AppStorage } from '../src/infrastructure/storage/repositories'
import { settingsSchema } from '../src/shared/schemas'
import { bearerToken, type VerifyToken } from './_middleware/auth'
import { errorResponse, toApiError } from './_middleware/errors'
import { bankDraftBody, cdtDraftBody, cdtListQuery, renewBody } from './_routes/schemas'

/** Dependencias inyectables: así la API se prueba sin Neon ni Clerk reales. */
export interface ApiDeps {
  verifyToken: VerifyToken
  /** Ejecuta `fn` con el almacenamiento del usuario (y libera la conexión al terminar). */
  withStorage: <T>(userId: string, fn: (storage: AppStorage) => Promise<T>) => Promise<T>
}

interface Env {
  Variables: { userId: string }
}

async function body<S extends z.ZodType>(c: Context, schema: S): Promise<z.output<S>> {
  let json: unknown
  try {
    json = await c.req.json()
  } catch {
    throw new StorageError('invalid_data', 'El cuerpo no es JSON válido')
  }
  const parsed = schema.safeParse(json)
  if (!parsed.success) {
    throw new StorageError('invalid_data', 'Datos inválidos', {
      details: parsed.error.issues.map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`),
    })
  }
  return parsed.data
}

/**
 * API REST versionada (/api/v1). Cada petición (salvo /health) exige un token
 * válido; el usuario sale del token y TODAS las consultas se filtran por él.
 */
export function createApp(deps: ApiDeps) {
  const app = new Hono<Env>().basePath('/api/v1')

  app.use('*', secureHeaders())
  app.use(
    '*',
    bodyLimit({
      maxSize: 1024 * 1024,
      onError: () => errorResponse(new StorageError('invalid_data', 'El cuerpo supera 1 MB')),
    }),
  )

  app.get('/health', (c) => c.json({ ok: true, version: 'v1' }))

  app.use('*', async (c, next) => {
    const token = bearerToken(c.req.header('authorization'))
    if (!token) return errorResponse(new StorageError('unauthorized', 'Falta el token'))
    c.set('userId', await deps.verifyToken(token))
    return next()
  })

  const withUser = <T>(c: Context<Env>, fn: (s: AppStorage) => Promise<T>) =>
    deps.withStorage(c.get('userId'), fn)

  // Bancos
  app.get('/banks', async (c) => c.json(await withUser(c, (s) => s.banks.list())))
  app.post('/banks', async (c) => {
    const draft = await body(c, bankDraftBody)
    return c.json(await withUser(c, (s) => s.banks.create(draft)), 201)
  })
  app.get('/banks/:id', async (c) => {
    const bank = await withUser(c, (s) => s.banks.get(c.req.param('id')))
    if (!bank) throw new StorageError('not_found', 'Banco no encontrado')
    return c.json(bank)
  })
  app.put('/banks/:id', async (c) => {
    const draft = await body(c, bankDraftBody)
    return c.json(await withUser(c, (s) => s.banks.update(c.req.param('id'), draft)))
  })
  app.delete('/banks/:id', async (c) => {
    await withUser(c, (s) => s.banks.remove(c.req.param('id')))
    return c.body(null, 204)
  })

  // CDT
  app.get('/cdts', async (c) => {
    const parsed = cdtListQuery.safeParse(c.req.query())
    if (!parsed.success) throw new StorageError('invalid_data', 'Filtros inválidos')
    const { bankId, estado } = parsed.data
    const filter = { ...(bankId ? { bankId } : {}), ...(estado ? { estado } : {}) }
    return c.json(await withUser(c, (s) => s.cdts.list(filter)))
  })
  app.post('/cdts', async (c) => {
    const draft = await body(c, cdtDraftBody)
    return c.json(await withUser(c, (s) => s.cdts.create(draft)), 201)
  })
  app.get('/cdts/:id', async (c) => {
    const cdt = await withUser(c, (s) => s.cdts.get(c.req.param('id')))
    if (!cdt) throw new StorageError('not_found', 'CDT no encontrado')
    return c.json(cdt)
  })
  app.put('/cdts/:id', async (c) => {
    const draft = await body(c, cdtDraftBody)
    return c.json(await withUser(c, (s) => s.cdts.update(c.req.param('id'), draft)))
  })
  app.delete('/cdts/:id', async (c) => {
    await withUser(c, (s) => s.cdts.remove(c.req.param('id')))
    return c.body(null, 204)
  })
  app.post('/cdts/:id/renovar', async (c) => {
    const opciones = await body(c, renewBody)
    return c.json(await withUser(c, (s) => s.cdts.renew(c.req.param('id'), opciones)), 201)
  })

  // Ajustes
  app.get('/settings', async (c) => c.json(await withUser(c, (s) => s.settings.get())))
  app.put('/settings', async (c) => {
    const settings = await body(c, settingsSchema)
    return c.json(await withUser(c, (s) => s.settings.save(settings)))
  })

  // Datos (respaldo, combinar, borrar todo)
  app.get('/data/export', async (c) => c.json(await withUser(c, (s) => s.data.exportAll())))
  app.post('/data/import', async (c) => {
    const backup: unknown = await c.req.json().catch(() => null)
    return c.json(await withUser(c, (s) => s.data.importAll(backup)))
  })
  app.post('/data/merge', async (c) => {
    const incoming: unknown = await c.req.json().catch(() => null)
    return c.json(
      await withUser(c, (s) =>
        s.data.merge(incoming as Parameters<AppStorage['data']['merge']>[0]),
      ),
    )
  })
  app.delete('/data', async (c) => {
    await withUser(c, (s) => s.data.clear())
    return c.body(null, 204)
  })

  app.notFound(() => errorResponse(new StorageError('not_found', 'Ruta no encontrada')))
  app.onError((error) => errorResponse(toApiError(error)))

  return app
}

export type ApiApp = ReturnType<typeof createApp>
