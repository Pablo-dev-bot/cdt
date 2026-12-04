import { useEffect, useRef } from 'react'
import type { AuthService } from '@/infrastructure/auth'

interface ProviderSignInProps {
  mount: NonNullable<AuthService['mountSignIn']>
  redirectTo: string
}

/** Monta el formulario propio del proveedor (p. ej. Clerk) dentro de la app. */
export function ProviderSignIn({ mount, redirectTo }: ProviderSignInProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    return mount(element, { redirectTo })
  }, [mount, redirectTo])

  return <div ref={ref} className="flex min-h-96 justify-center" />
}
