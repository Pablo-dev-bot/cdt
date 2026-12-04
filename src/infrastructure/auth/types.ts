export interface AuthUser {
  id: string
  email: string | null
}

/** Códigos de error de autenticación; la UI los traduce. */
export type AuthErrorCode =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'user_exists'
  | 'weak_password'
  | 'rate_limited'
  | 'unavailable'
  | 'not_configured'

export class AuthError extends Error {
  readonly code: AuthErrorCode

  constructor(code: AuthErrorCode, message: string, options: { cause?: unknown } = {}) {
    super(message, { cause: options.cause })
    this.name = 'AuthError'
    this.code = code
  }
}

/**
 * Autenticación por correo y contraseña. La implementa cada proveedor remoto
 * (Supabase Auth; en la fase 8, Neon Auth o Clerk). El modo local no tiene.
 */
export interface AuthService {
  getUser: () => Promise<AuthUser | null>
  /** Avisa cada vez que cambia la sesión (ingreso, salida, expiración). */
  onChange: (listener: (user: AuthUser | null) => void) => () => void
  signIn: (email: string, password: string) => Promise<AuthUser>
  /** `needsConfirmation`: el proveedor exige confirmar el correo antes de ingresar. */
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>
  signOut: () => Promise<void>
  /** Token de sesión para llamar a la API propia (proveedores con API, p. ej. Neon). */
  getToken?: () => Promise<string | null>
  /**
   * Si el proveedor trae su propio formulario (p. ej. Clerk), lo monta en el
   * elemento y devuelve la función para desmontarlo. Si no existe, la app usa
   * su formulario de correo y contraseña.
   */
  mountSignIn?: (element: HTMLDivElement, options: { redirectTo: string }) => () => void
}
