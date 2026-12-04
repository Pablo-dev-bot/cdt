import { env, type DbProvider } from '@/shared/config'
import { getAuth } from '../auth'
import { StorageError } from './errors'
import { browserKeyValueStore } from './local/keyValueStore'
import { lazyStorage } from './lazyStorage'
import { createLocalStorage } from './local/localStorageProvider'
import type { AppStorage } from './repositories'

/**
 * Fábrica de almacenamiento según VITE_DB_PROVIDER. Es el ÚNICO punto de
 * entrada de la app a la persistencia: stores y UI importan desde
 * "@/infrastructure/storage" y nunca conocen al proveedor concreto.
 */
export function createStorage(provider: DbProvider): AppStorage {
  switch (provider) {
    case 'local':
      return createLocalStorage({ store: browserKeyValueStore().store })
    case 'supabase':
      return lazyStorage('supabase', async () =>
        (await import('./supabase/supabaseProvider')).createSupabaseStorage(),
      )
    case 'neon':
      // La API (Vercel) es la única que conoce DATABASE_URL; el navegador usa el token de Clerk.
      return lazyStorage('neon', async () =>
        (await import('./neon/apiStorage')).createApiStorage({
          baseUrl: env.VITE_API_BASE_URL,
          getToken: async () => {
            const auth = getAuth()
            if (!auth?.getToken) {
              throw new StorageError('not_configured', 'Autenticación de Neon sin configurar')
            }
            return auth.getToken()
          },
        }),
      )
  }
}

let instance: AppStorage | null = null

/** Instancia única perezosa del proveedor configurado. */
export function getStorage(): AppStorage {
  instance ??= createStorage(env.VITE_DB_PROVIDER)
  return instance
}

/** Solo para pruebas: reemplaza (o reinicia con null) la instancia única. */
export function setStorageForTesting(storage: AppStorage | null): void {
  instance = storage
}

/** true si los datos locales sobreviven al cerrar el navegador. */
export function isLocalStoragePersistent(): boolean {
  return browserKeyValueStore().persistent
}

export type {
  AppStorage,
  BankDraft,
  BankRepository,
  CdtListFilter,
  CdtRepository,
  DataRepository,
  ImportResult,
  SettingsRepository,
} from './repositories'
export { StorageError, toStorageError, type StorageErrorCode } from './errors'
export { buildSeed, esDatoDeEjemplo, SEED_ID_PREFIX } from './seed'
export { createLocalStorage, LOCAL_DATA_KEY } from './local/localStorageProvider'
export { lazyStorage } from './lazyStorage'
export { createApiStorage } from './neon/apiStorage'

/** Datos guardados en ESTE navegador (para subirlos a la nube); null si no hay. */
export async function readBrowserData() {
  const local = createLocalStorage({ store: browserKeyValueStore().store })
  const backup = await local.data.exportAll()
  return backup.banks.length + backup.cdts.length > 0 ? backup : null
}
export { createMemoryKeyValueStore, type KeyValueStore } from './local/keyValueStore'
