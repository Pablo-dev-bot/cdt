import { existsSync } from 'node:fs'
import { defineConfig } from 'drizzle-kit'

// drizzle-kit no lee .env.local por sí solo: se carga aquí (si existe).
if (existsSync('.env.local')) process.loadEnvFile('.env.local')

/**
 * drizzle-kit: genera migraciones versionadas desde api/_db/schema.ts.
 *   npm run db:generate  → crea el SQL en api/_db/migrations (sin conexión)
 *   npm run db:migrate   → aplica las pendientes en DATABASE_URL (Neon)
 * Nunca cambies el esquema a mano en la consola de Neon.
 */
export default defineConfig({
  dialect: 'postgresql',
  schema: './api/_db/schema.ts',
  out: './api/_db/migrations',
  dbCredentials: { url: process.env['DATABASE_URL'] ?? '' },
  strict: true,
})
