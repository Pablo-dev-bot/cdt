import { Clerk } from '@clerk/clerk-js'
import { esMX } from '@clerk/localizations'
import { ui } from '@clerk/ui'
import { AuthError, type AuthService, type AuthUser } from './types'

interface ClerkUserLike {
  id: string
  primaryEmailAddress?: { emailAddress: string } | null
}

function toUser(user: ClerkUserLike | null | undefined): AuthUser | null {
  return user ? { id: user.id, email: user.primaryEmailAddress?.emailAddress ?? null } : null
}

/**
 * Autenticación con Clerk (modo Neon). El ingreso y el registro usan el
 * componente oficial de Clerk (verificación de correo, recuperación, etc.)
 * montado en /ingresar, en español. La API valida el token de sesión.
 */
export async function createClerkAuth(publishableKey: string): Promise<AuthService> {
  const clerk = new Clerk(publishableKey)
  // clerk-js v6 separa los componentes visuales en @clerk/ui: al empaquetar Clerk
  // (en vez de cargarlo desde su CDN) hay que pasarlos aquí, o mountSignIn no
  // muestra nada y no avisa.
  if (!ui.ClerkUI) throw new AuthError('not_configured', 'No se pudo cargar @clerk/ui')
  await clerk.load({ localization: esMX, ui: { ClerkUI: ui.ClerkUI } })

  return {
    getUser: () => Promise.resolve(toUser(clerk.user)),
    onChange: (listener) =>
      clerk.addListener(({ user }) => {
        listener(toUser(user))
      }),
    signIn: async (email, password) => {
      const signIn = clerk.client?.signIn
      if (!signIn) throw new AuthError('unavailable', 'Clerk no está listo')
      try {
        const attempt = await signIn.create({ identifier: email, password })
        if (attempt.status !== 'complete' || !attempt.createdSessionId) {
          throw new AuthError('unavailable', 'Se requiere un paso adicional de verificación')
        }
        await clerk.setActive({ session: attempt.createdSessionId })
      } catch (error) {
        if (error instanceof AuthError) throw error
        throw new AuthError('invalid_credentials', 'No se pudo ingresar', { cause: error })
      }
      const user = toUser(clerk.user)
      if (!user) throw new AuthError('unavailable', 'No se recibió el usuario')
      return user
    },
    // El registro (con verificación de correo) lo hace el componente de Clerk.
    signUp: () =>
      Promise.reject(new AuthError('unavailable', 'Usa el formulario de registro de Clerk')),
    signOut: async () => {
      await clerk.signOut()
    },
    getToken: async () => (await clerk.session?.getToken()) ?? null,
    mountSignIn: (element, { redirectTo }) => {
      clerk.mountSignIn(element, {
        routing: 'hash',
        withSignUp: true,
        fallbackRedirectUrl: redirectTo,
      })
      return () => {
        clerk.unmountSignIn(element)
      }
    },
  }
}
