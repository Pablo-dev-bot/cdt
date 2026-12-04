import { env, type DbProvider } from '@/shared/config'
import { AuthError, type AuthService } from './types'

function toAuthError(error: unknown): unknown {
  return error instanceof Error && 'code' in error && error.code === 'not_configured'
    ? new AuthError('not_configured', error.message, { cause: error })
    : error
}

/**
 * Envuelve un servicio que se descarga en diferido (supabase-js, Clerk): la
 * implementación se carga en el primer uso y un fallo se reintenta luego.
 */
function lazyAuth(
  load: () => Promise<AuthService>,
  { mountable }: { mountable: boolean },
): AuthService {
  let pending: Promise<AuthService> | null = null
  const get = () => {
    pending ??= load().catch((error: unknown) => {
      pending = null
      throw toAuthError(error)
    })
    return pending
  }

  const service: AuthService = {
    getUser: async () => (await get()).getUser(),
    onChange: (listener) => {
      let unsubscribe: (() => void) | null = null
      let cancelled = false
      void get().then((auth) => {
        if (!cancelled) unsubscribe = auth.onChange(listener)
      })
      return () => {
        cancelled = true
        unsubscribe?.()
      }
    },
    signIn: async (email, password) => (await get()).signIn(email, password),
    signUp: async (email, password) => (await get()).signUp(email, password),
    signOut: async () => (await get()).signOut(),
    getToken: async () => {
      const auth = await get()
      return auth.getToken ? auth.getToken() : null
    },
  }

  if (mountable) {
    service.mountSignIn = (element, options) => {
      let unmount: (() => void) | null = null
      let cancelled = false
      void get().then((auth) => {
        if (!cancelled) unmount = auth.mountSignIn?.(element, options) ?? null
      })
      return () => {
        cancelled = true
        unmount?.()
      }
    }
  }
  return service
}

/**
 * Servicio de autenticación según VITE_DB_PROVIDER, o null en modo local
 * (sin cuenta). Supabase usa Supabase Auth; Neon usa Clerk.
 */
export function createAuth(provider: DbProvider): AuthService | null {
  switch (provider) {
    case 'local':
      return null
    case 'supabase':
      return lazyAuth(async () => (await import('./supabaseAuth')).createSupabaseAuth(), {
        mountable: false,
      })
    case 'neon':
      return lazyAuth(
        async () => {
          const key = env.VITE_CLERK_PUBLISHABLE_KEY?.trim()
          if (!key) {
            throw new AuthError('not_configured', 'Falta VITE_CLERK_PUBLISHABLE_KEY en .env.local')
          }
          return (await import('./clerkAuth')).createClerkAuth(key)
        },
        { mountable: true },
      )
  }
}

let instance: AuthService | null | undefined

export function getAuth(): AuthService | null {
  if (instance === undefined) instance = createAuth(env.VITE_DB_PROVIDER)
  return instance
}

/** Solo para pruebas. */
export function setAuthForTesting(auth: AuthService | null | undefined): void {
  instance = auth
}

export { AuthError, type AuthErrorCode, type AuthService, type AuthUser } from './types'
