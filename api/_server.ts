import { Pool } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import { createApp } from './_app'
import { createServerStorage } from './_db/repository'
import * as schema from './_db/schema'
import { createClerkVerifier } from './_middleware/auth'

type ServerEnv = Record<string, string | undefined>

function required(env: ServerEnv, name: string): string {
  const value = env[name]?.trim()
  if (!value) throw new Error(`Falta la variable de entorno del servidor ${name}`)
  return value
}

/**
 * App de producción: Neon (Drizzle + driver serverless) y Clerk.
 * Variables SOLO del servidor (nunca con prefijo VITE_):
 *   DATABASE_URL, CLERK_ISSUER, CLERK_AUTHORIZED_PARTIES (opcional, separadas por coma)
 */
export function createProductionApp(env: ServerEnv = process.env) {
  const databaseUrl = required(env, 'DATABASE_URL')
  const verifyToken = createClerkVerifier({
    issuer: required(env, 'CLERK_ISSUER'),
    authorizedParties: (env['CLERK_AUTHORIZED_PARTIES'] ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  })

  // Pool compartido entre peticiones de la misma instancia (Vercel reutiliza las
  // instancias). Medido: abrir una conexión nueva cuesta ~2 s (WebSocket + TLS hasta
  // la región de Neon) y una consulta sobre una conexión abierta ~180 ms. Las
  // conexiones inactivas se cierran solas a los 60 s (cubre acciones seguidas del
  // usuario sin ocupar el límite de conexiones de Neon).
  let pool: Pool | null = null
  const getDb = () => {
    if (!pool) {
      pool = new Pool({ connectionString: databaseUrl, max: 5, idleTimeoutMillis: 60_000 })
      pool.on('error', (error: Error) => {
        console.error('Error en una conexión inactiva con Neon', error)
      })
    }
    return drizzle({ client: pool, schema })
  }

  return createApp({
    verifyToken,
    withStorage: (userId, fn) => fn(createServerStorage(getDb(), userId)),
  })
}
