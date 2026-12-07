import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import { AuthGate, SIGN_IN_PATH } from '@/features/auth'
import { featureFlags } from '@/shared/config'
import { t } from '@/shared/i18n'
import { Disclaimer, Toaster } from '@/shared/ui'
import { AuthLayout } from './AuthLayout'
import { BottomNav } from './BottomNav'
import { DebugPanel } from './DebugPanel'
import { PageSkeleton } from './PageSkeleton'
import { SideNav } from './SideNav'
import { TopBar } from './TopBar'

/**
 * Layout mobile-first: barra superior + navegación inferior en el celular;
 * barra lateral fija desde md (768 px). La pantalla de ingreso usa su propio
 * layout, sin navegación.
 */
export function AppLayout() {
  const { pathname } = useLocation()
  // Sin auth (modo local) /ingresar no existe: se muestra el 404 con la navegación.
  if (featureFlags.auth && pathname === SIGN_IN_PATH) return <AuthLayout />

  return (
    <div className="min-h-dvh md:flex">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-lg bg-brand px-4 py-2 text-brand-fg focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t.app.skipToContent}
      </a>
      <SideNav />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main
          id="contenido"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-28 sm:px-6 md:pt-8 md:pb-8"
        >
          <AuthGate fallback={<PageSkeleton />}>
            <Outlet />
          </AuthGate>
          <Disclaimer />
        </main>
      </div>
      <BottomNav />
      <Toaster />
      <DebugPanel />
      <ScrollRestoration />
    </div>
  )
}
