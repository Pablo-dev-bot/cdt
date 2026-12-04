import type { AuthError as SupabaseAuthError, User } from '@supabase/supabase-js'
import { getSupabaseClient, type AppSupabaseClient } from '../supabase/client'
import { AuthError, type AuthErrorCode, type AuthService, type AuthUser } from './types'

function toUser(user: User | null | undefined): AuthUser | null {
  return user ? { id: user.id, email: user.email ?? null } : null
}

const CODE_MAP: Record<string, AuthErrorCode> = {
  invalid_credentials: 'invalid_credentials',
  email_not_confirmed: 'email_not_confirmed',
  user_already_exists: 'user_exists',
  email_exists: 'user_exists',
  weak_password: 'weak_password',
  over_email_send_rate_limit: 'rate_limited',
  over_request_rate_limit: 'rate_limited',
}

export function fromSupabaseAuthError(error: SupabaseAuthError): AuthError {
  const code = (error.code && CODE_MAP[error.code]) ?? 'unavailable'
  return new AuthError(code, error.message, { cause: error })
}

/** Supabase Auth con correo y contraseña. */
export function createSupabaseAuth(client: AppSupabaseClient = getSupabaseClient()): AuthService {
  return {
    getUser: async () => {
      const { data } = await client.auth.getSession()
      return toUser(data.session?.user)
    },
    onChange: (listener) => {
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        listener(toUser(session?.user))
      })
      return () => {
        data.subscription.unsubscribe()
      }
    },
    signIn: async (email, password) => {
      const { data, error } = await client.auth.signInWithPassword({ email, password })
      if (error) throw fromSupabaseAuthError(error)
      const user = toUser(data.user)
      if (!user) throw new AuthError('unavailable', 'No se recibió el usuario')
      return user
    },
    signUp: async (email, password) => {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      })
      if (error) throw fromSupabaseAuthError(error)
      // Si el correo ya existe y la confirmación está activa, Supabase devuelve
      // un usuario sin identidades (para no revelar qué correos existen).
      if (data.user && data.user.identities?.length === 0) {
        throw new AuthError('user_exists', 'El correo ya está registrado')
      }
      return { needsConfirmation: data.session === null }
    },
    signOut: async () => {
      const { error } = await client.auth.signOut()
      if (error) throw fromSupabaseAuthError(error)
    },
  }
}
