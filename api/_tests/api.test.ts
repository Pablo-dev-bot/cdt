// @vitest-environment node
import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWK } from 'jose'
import { beforeAll, describe, expect, it } from 'vitest'
import { describeStorageContract } from '../../src/infrastructure/storage/__tests__/storageContract'
import { createApiStorage } from '../../src/infrastructure/storage/neon/apiStorage'
import { createApp } from '../_app'
import { createServerStorage } from '../_db/repository'
import * as schema from '../_db/schema'
import { createClerkVerifier } from '../_middleware/auth'
import { originalRequest } from '../v1'

/**
 * Pruebas de punta a punta de la API v1 sin red ni cuentas externas:
 * cliente HTTP del navegador → Hono → verificación de JWT (claves RSA
 * generadas aquí, como las de Clerk) → Drizzle → PostgreSQL (PGlite) con las
 * migraciones reales de api/_db/migrations.
 */
const ISSUER = 'https://prueba.clerk.accounts.dev'
const ORIGIN = 'http://localhost:5173'

const db = drizzle({ client: new PGlite(), schema })
let privateKey: CryptoKey
let foreignKey: CryptoKey
let jwk: JWK

async function token(
  sub: string,
  { key = privateKey, issuer = ISSUER, azp = ORIGIN, expiresIn = '5m' } = {},
) {
  return new SignJWT({ azp })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setSubject(sub)
    .setIssuer(issuer)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(key)
}

let app: ReturnType<typeof createApp>

beforeAll(async () => {
  await migrate(db, { migrationsFolder: 'api/_db/migrations' })
  const pair = await generateKeyPair('RS256', { extractable: true })
  privateKey = pair.privateKey
  foreignKey = (await generateKeyPair('RS256')).privateKey
  jwk = { ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256' }
  app = createApp({
    verifyToken: createClerkVerifier({
      issuer: ISSUER,
      keys: createLocalJWKSet({ keys: [jwk] }),
      authorizedParties: [ORIGIN],
    }),
    withStorage: (userId, fn) => fn(createServerStorage(db, userId)),
  })
})

const fetchApp: typeof fetch = (input, init) =>
  Promise.resolve(app.request(input instanceof Request ? input : String(input), init))

let userCounter = 0
async function storageFor(sub = `user_test_${String(++userCounter)}`) {
  const jwt = await token(sub)
  return createApiStorage({
    baseUrl: 'http://api.test/api/v1',
    getToken: () => Promise.resolve(jwt),
    fetchFn: fetchApp,
  })
}

// Mismo contrato que local y Supabase; un usuario nuevo por prueba = almacenamiento vacío.
describeStorageContract('Neon (cliente HTTP → API Hono → Drizzle/PGlite)', () => storageFor())

describe('API v1: autenticación', () => {
  const get = (path: string, headers: Record<string, string> = {}) =>
    app.request(`http://api.test/api/v1${path}`, { headers })

  it('/health responde sin token', async () => {
    const res = await get('/health')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, version: 'v1' })
  })

  it('sin token, con firma ajena, vencido, de otro emisor u otro origen: 401', async () => {
    const casos: Record<string, string>[] = [
      {},
      { authorization: `Bearer ${await token('u1', { key: foreignKey })}` },
      { authorization: `Bearer ${await token('u1', { expiresIn: '-1m' })}` },
      { authorization: `Bearer ${await token('u1', { issuer: 'https://otro.example' })}` },
      { authorization: `Bearer ${await token('u1', { azp: 'https://sitio-malicioso.example' })}` },
      { authorization: 'Bearer no-es-un-jwt' },
    ]
    for (const headers of casos) {
      const res = await get('/banks', headers)
      expect(res.status).toBe(401)
      expect(await res.json()).toMatchObject({ error: { code: 'unauthorized' } })
    }
  })

  it('cabeceras de seguridad y 404 en JSON', async () => {
    const res = await get('/no-existe', { authorization: `Bearer ${await token('u1')}` })
    expect(res.status).toBe(404)
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    expect(await res.json()).toMatchObject({ error: { code: 'not_found' } })
  })
})

describe('API v1: aislamiento entre usuarios', () => {
  it('B no ve, ni modifica, ni borra lo de A', async () => {
    const a = await storageFor('user_A')
    const b = await storageFor('user_B')
    const bank = await a.banks.create({
      nombre: 'Banco A',
      color: '#257de0',
      tasaEA: 0.1,
      fechaActualizacionTasa: '2026-12-01',
      montoMinimo: 0,
      plazosDisponibles: [180],
    })
    expect(await b.banks.list()).toEqual([])
    expect(await b.banks.get(bank.id)).toBeNull()
    await expect(b.banks.update(bank.id, { ...bank, nombre: 'hack' })).rejects.toMatchObject({
      code: 'not_found',
    })
    await expect(b.banks.remove(bank.id)).rejects.toMatchObject({ code: 'not_found' })
    await b.data.clear()
    expect(await a.banks.list()).toHaveLength(1)
  })
})

describe('API v1: validación', () => {
  const post = async (path: string, body: string) =>
    app.request(`http://api.test/api/v1${path}`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${await token('u_val')}`,
        'content-type': 'application/json',
      },
      body,
    })

  it('JSON inválido o datos fuera de rango: 422 con detalles', async () => {
    const malJson = await post('/banks', '{no es json')
    expect(malJson.status).toBe(422)
    const fuera = await post('/banks', JSON.stringify({ nombre: '', color: 'rojo', tasaEA: 5 }))
    expect(fuera.status).toBe(422)
    const json = (await fuera.json()) as { error: { details: string[] } }
    expect(json.error.details.length).toBeGreaterThan(0)
  })

  it('una tasa en porcentaje (10 en vez de 0,10) se rechaza', async () => {
    const res = await post(
      '/cdts',
      JSON.stringify({
        bankId: 'x',
        montoInvertido: 1_000_000,
        tasaEA: 10,
        plazoDias: 180,
        fechaApertura: '2026-01-01',
        periodicidadPago: 'al_vencimiento',
        baseDias: 360,
        renovacionAutomatica: false,
      }),
    )
    expect(res.status).toBe(422)
  })
})

describe('Entrada de Vercel', () => {
  it('reconstruye la ruta original reescrita por vercel.json', () => {
    const r = originalRequest(new Request('https://app.example/api/v1?__ruta=cdts/abc/renovar&x=1'))
    expect(new URL(r.url).pathname).toBe('/api/v1/cdts/abc/renovar')
    expect(new URL(r.url).searchParams.get('x')).toBe('1')
    expect(new URL(r.url).searchParams.has('__ruta')).toBe(false)
  })

  it('no toca peticiones que ya traen la ruta completa', () => {
    const req = new Request('https://app.example/api/v1/banks?__ruta=otra')
    expect(originalRequest(req)).toBe(req)
  })
})
