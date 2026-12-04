import { useEffect, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuthStore } from '../store/authStore'

export const SIGN_IN_PATH = '/ingresar'

interface AuthGateProps {
  children: ReactNode
  /** Qué mostrar mientras se recupera la sesión. */
  fallback: ReactNode
}

/**
 * Protege la app con un proveedor remoto: sin sesión redirige a /ingresar
 * (recordando a dónde ibas). En modo local no hace nada.
 */
export function AuthGate({ children, fallback }: AuthGateProps) {
  const status = useAuthStore((s) => s.status)
  const init = useAuthStore((s) => s.init)
  const location = useLocation()

  useEffect(() => {
    init()
  }, [init])

  if (status === 'disabled') return children
  if (status === 'loading') return fallback

  const onSignIn = location.pathname === SIGN_IN_PATH
  if (status === 'signedOut' && !onSignIn) {
    const next = location.pathname + location.search
    return <Navigate to={`${SIGN_IN_PATH}?siguiente=${encodeURIComponent(next)}`} replace />
  }
  if (status === 'signedIn' && onSignIn) {
    const next = new URLSearchParams(location.search).get('siguiente')
    // Solo rutas internas: evita redirecciones abiertas a otros sitios.
    const safe = next?.startsWith('/') && !next.startsWith('//') ? next : '/'
    return <Navigate to={safe} replace />
  }
  return children
}
