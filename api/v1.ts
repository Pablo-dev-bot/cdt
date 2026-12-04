import { createProductionApp } from './_server'

/**
 * Función de Vercel para /api/v1/*. vercel.json reescribe /api/v1/<ruta> a
 * /api/v1?__ruta=<ruta>; aquí se reconstruye la URL original para Hono,
 * funcione como funcione la reescritura en el entorno.
 */
let app: ReturnType<typeof createProductionApp> | null = null

export function originalRequest(request: Request): Request {
  const url = new URL(request.url)
  const ruta = url.searchParams.get('__ruta')
  if (ruta === null || url.pathname.startsWith('/api/v1/')) return request
  url.searchParams.delete('__ruta')
  url.pathname = `/api/v1/${ruta}`
  return new Request(url, request)
}

async function handler(request: Request): Promise<Response> {
  try {
    app ??= createProductionApp()
  } catch (error) {
    console.error(error)
    return Response.json(
      { error: { code: 'not_configured', message: 'API sin configurar', details: [] } },
      { status: 503 },
    )
  }
  return app.fetch(originalRequest(request))
}

export const GET = handler
export const POST = handler
export const PUT = handler
export const DELETE = handler
export const OPTIONS = handler
