import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'
import { reloadAll, resetAll } from '@/features/settings'
import { AuthError, getAuth, type AuthService, type AuthUser } from '@/infrastructure/auth'

export type AuthStatus = 'disabled' | 'loading' | 'signedIn' | 'signedOut'

export interface AuthState {
  status: AuthStatus
  user: AuthUser | null
  /** Error al iniciar el servicio (p. ej. variables sin configurar). */
  error: AuthError | null
  /** Arranca la escucha de sesión. Idempotente. */
  init: () => void
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>
  signOut: () => Promise<void>
}

function toAuthError(error: unknown): AuthError {
  if (error instanceof AuthError) return error
  const code =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'not_configured'
      ? 'not_configured'
      : 'unavailable'
  return new AuthError(code, error instanceof Error ? error.message : String(error), {
    cause: error,
  })
}

/**
 * Estado de la sesión. Al cambiar de usuario (o salir) vacía los stores de
 * datos para no mostrar información de otra sesión, y recarga al entrar.
 */
export function createAuthStore(getService: () => AuthService | null): StoreApi<AuthState> {
  // Servicio cuya sesión ya se escucha (si cambia, p. ej. en pruebas, se reinicia).
  let startedFor: AuthService | null = null
  let unsubscribe: (() => void) | null = null

  return createStore<AuthState>()((set, get) => {
    const applyUser = (user: AuthUser | null) => {
      const previous = get().user
      set({ user, status: user ? 'signedIn' : 'signedOut', error: null })
      if (previous?.id !== user?.id) {
        resetAll()
        if (user) void reloadAll()
      }
    }

    const service = () => {
      const auth = getService()
      if (!auth) throw new AuthError('not_configured', 'Autenticación no disponible')
      return auth
    }

    return {
      status: getService() ? 'loading' : 'disabled',
      user: null,
      error: null,
      init: () => {
        const auth = getService()
        if (!auth || startedFor === auth) return
        unsubscribe?.()
        startedFor = auth
        auth
          .getUser()
          .then((user) => {
            set({ user, status: user ? 'signedIn' : 'signedOut' })
          })
          .catch((error: unknown) => {
            set({ status: 'signedOut', error: toAuthError(error) })
          })
        unsubscribe = auth.onChange(applyUser)
      },
      signIn: async (email, password) => {
        try {
          applyUser(await service().signIn(email, password))
        } catch (error) {
          throw toAuthError(error)
        }
      },
      signUp: async (email, password) => {
        try {
          return await service().signUp(email, password)
        } catch (error) {
          throw toAuthError(error)
        }
      },
      signOut: async () => {
        try {
          await service().signOut()
          applyUser(null)
        } catch (error) {
          throw toAuthError(error)
        }
      },
    }
  })
}

export const authStore = createAuthStore(getAuth)

export function useAuthStore<T>(selector: (state: AuthState) => T): T {
  return useStore(authStore, selector)
}
