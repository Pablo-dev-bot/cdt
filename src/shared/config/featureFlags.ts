import { env, type AppEnv } from './env'

/**
 * Feature flags: permiten integrar funciones en desarrollo sin exponerlas.
 * Para agregar una: declara VITE_FF_<NOMBRE> en .env.example, en vite-env.d.ts
 * y en envSchema, y mapea aquí su nombre legible.
 */
export interface FeatureFlags {
  simulator: boolean
  auth: boolean
  debugPanel: boolean
}

export function flagsFromEnv(source: AppEnv): FeatureFlags {
  return {
    simulator: source.VITE_FF_SIMULATOR,
    // Con un proveedor remoto la autenticación es obligatoria.
    auth: source.VITE_FF_AUTH || source.VITE_DB_PROVIDER !== 'local',
    debugPanel: source.VITE_FF_DEBUG_PANEL,
  }
}

export const featureFlags: Readonly<FeatureFlags> = Object.freeze(flagsFromEnv(env))

export type FeatureFlagName = keyof FeatureFlags

export function isFeatureEnabled(name: FeatureFlagName): boolean {
  return featureFlags[name]
}
