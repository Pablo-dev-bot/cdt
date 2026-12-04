import { serve } from '@hono/node-server'
import { createProductionApp } from './_server'

/**
 * Servidor local de la API (npm run dev:api) en http://localhost:8787.
 * Lee DATABASE_URL y CLERK_ISSUER de .env.local. Vite reenvía /api a este puerto.
 * Registra cada petición (método, ruta, estado, tiempo); nunca cabeceras ni token.
 */
try {
  process.loadEnvFile('.env.local')
} catch {
  console.warn('No se encontró .env.local; se usan las variables del sistema.')
}

const app = createProductionApp()
const port = Number(process.env['API_PORT'] ?? 8787)

serve(
  {
    fetch: async (request) => {
      const start = performance.now()
      const response = await app.fetch(request)
      const { pathname, search } = new URL(request.url)
      const ms = Math.round(performance.now() - start)
      console.log(
        `${request.method} ${pathname}${search} → ${String(response.status)} (${String(ms)} ms)`,
      )
      return response
    },
    port,
  },
  () => {
    console.log(`API v1 escuchando en http://localhost:${String(port)}/api/v1/health`)
  },
)
