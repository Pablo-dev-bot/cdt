import { describe, expect, it } from 'vitest'
import { parseEnv } from './env'
import { flagsFromEnv } from './featureFlags'

describe('parseEnv', () => {
  it('usa localStorage y valores por defecto cuando no hay variables', () => {
    const env = parseEnv({})
    expect(env.VITE_DB_PROVIDER).toBe('local')
    expect(env.VITE_API_BASE_URL).toBe('/api/v1')
    expect(env.VITE_FF_SIMULATOR).toBe(true)
    expect(env.VITE_FF_AUTH).toBe(false)
  })

  it('convierte las banderas "true"/"false" a booleanos', () => {
    const env = parseEnv({ VITE_FF_SIMULATOR: 'false', VITE_FF_AUTH: 'true' })
    expect(env.VITE_FF_SIMULATOR).toBe(false)
    expect(env.VITE_FF_AUTH).toBe(true)
  })

  it('rechaza un proveedor desconocido con mensaje claro', () => {
    expect(() => parseEnv({ VITE_DB_PROVIDER: 'mysql' })).toThrow(/Variables de entorno inválidas/)
  })
})

describe('flagsFromEnv', () => {
  it('exige autenticación con un proveedor remoto aunque el flag esté apagado', () => {
    expect(flagsFromEnv(parseEnv({ VITE_DB_PROVIDER: 'supabase' })).auth).toBe(true)
    expect(flagsFromEnv(parseEnv({ VITE_DB_PROVIDER: 'local' })).auth).toBe(false)
  })
})
