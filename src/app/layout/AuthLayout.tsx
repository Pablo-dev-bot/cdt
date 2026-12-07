import { Outlet, ScrollRestoration } from 'react-router'
import { AuthGate } from '@/features/auth'
import { t } from '@/shared/i18n'
import { Disclaimer, Toaster } from '@/shared/ui'
import { DebugPanel } from './DebugPanel'
import { Logo } from './Logo'
import { PageSkeleton } from './PageSkeleton'
import { ThemeToggle } from './ThemeToggle'

/**
 * Layout de la pantalla de ingreso: solo la marca y la caja de acceso, centradas.
 * Sin barra lateral ni navegación: sin sesión ninguna sección es accesible.
 */
export function AuthLayout() {
  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center justify-center px-4 pt-[env(safe-area-inset-top)]">
      {/* Resplandores verdes detrás del vidrio: lo que la caja desenfoca y refleja. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute top-[30%] left-1/2 size-[26rem] -translate-x-[85%] -translate-y-1/2 rounded-full bg-brand/25 blur-3xl" />
        <div className="absolute top-[70%] left-1/2 size-[22rem] -translate-x-[5%] -translate-y-1/2 rounded-full bg-brand/20 blur-3xl" />
      </div>
      <div className="absolute top-[max(0.5rem,env(safe-area-inset-top))] right-2">
        <ThemeToggle />
      </div>
      <main id="contenido" tabIndex={-1} className="w-full max-w-md py-10">
        <div className="mb-8 flex items-center justify-center gap-2">
          <Logo />
          <div>
            <p className="leading-tight font-bold">{t.app.name}</p>
            <p className="text-xs text-fg-muted">{t.app.tagline}</p>
          </div>
        </div>
        <AuthGate fallback={<PageSkeleton />}>
          <Outlet />
        </AuthGate>
        <Disclaimer />
      </main>
      <Toaster />
      <DebugPanel />
      <ScrollRestoration />
    </div>
  )
}
