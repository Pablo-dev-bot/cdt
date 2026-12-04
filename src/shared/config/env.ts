import { z } from 'zod'

const booleanFlag = (fallback: boolean) =>
  z
    .enum(['true', 'false', ''])
    .optional()
    .transform((value) => (value === undefined || value === '' ? fallback : value === 'true'))

/** Esquema de las variables de entorno públicas (VITE_*). */
export const envSchema = z.object({
  VITE_DB_PROVIDER: z
    .enum(['local', 'supabase', 'neon', ''])
    .optional()
    .transform((value) => (value === undefined || value === '' ? 'local' : value)),
  VITE_SUPABASE_URL: z.string().optional(),
  VITE_SUPABASE_ANON_KEY: z.string().optional(),
  VITE_CLERK_PUBLISHABLE_KEY: z.string().optional(),
  VITE_API_BASE_URL: z
    .string()
    .optional()
    .transform((value) => (value === undefined || value === '' ? '/api/v1' : value)),
  VITE_FF_SIMULATOR: booleanFlag(true),
  VITE_FF_AUTH: booleanFlag(false),
  VITE_FF_DEBUG_PANEL: booleanFlag(false),
})

export type AppEnv = z.output<typeof envSchema>
export type DbProvider = AppEnv['VITE_DB_PROVIDER']

/**
 * Valida un objeto de entorno. Falla temprano y con mensaje claro si una
 * variable tiene un valor inválido (p. ej. VITE_DB_PROVIDER=mysql).
 */
export function parseEnv(raw: unknown): AppEnv {
  const result = envSchema.safeParse(raw)
  if (!result.success) {
    throw new Error(`Variables de entorno inválidas:\n${z.prettifyError(result.error)}`)
  }
  return result.data
}

export const env: AppEnv = parseEnv(import.meta.env)
