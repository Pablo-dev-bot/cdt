import type { CSSProperties } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'
import { AuthGate } from '@/features/auth'
import { t } from '@/shared/i18n'
import { Disclaimer, Toaster } from '@/shared/ui'
import { DebugPanel } from './DebugPanel'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'

/** Orden de aparición escalonada de un bloque (ver .auth-item en index.css). */
const stagger = (i: number) => ({ '--i': i }) as CSSProperties

/**
 * Layout de la pantalla de ingreso: una sola caja de vidrio con la marca, el
 * formulario y el aviso legal. Sin barra lateral ni navegación: sin sesión
 * ninguna sección es accesible.
 */
export function AuthLayout() {
  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center justify-center px-4 pt-[env(safe-area-inset-top)]">
      {/* Resplandores verdes detrás del vidrio: lo que la caja desenfoca y refleja. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="auth-glow absolute top-[30%] left-1/2 size-[26rem] -translate-x-[85%] -translate-y-1/2 rounded-full bg-brand/25 blur-3xl" />
        <div className="auth-glow auth-glow--slow absolute top-[70%] left-1/2 size-[22rem] -translate-x-[5%] -translate-y-1/2 rounded-full bg-brand/20 blur-3xl" />
      </div>
      <div className="absolute top-[max(0.5rem,env(safe-area-inset-top))] right-2">
        <ThemeToggle />
      </div>
      <main id="contenido" tabIndex={-1} className="w-full max-w-md py-10">
        <section className="glass-card auth-enter px-5 pt-7 pb-2 sm:px-8 sm:pt-9">
          <div className="auth-item flex flex-col items-center text-center" style={stagger(0)}>
            <span className="auth-logo rounded-2xl">
              <Logo size="lg" />
            </span>
            <p className="mt-3 text-lg leading-tight font-bold">{t.app.name}</p>
            <p className="text-xs text-fg-muted">{t.app.tagline}</p>
          </div>
          <AuthGate
            fallback={
              <div className="mt-8 mb-6 h-72 animate-pulse rounded-2xl bg-surface-muted/60" />
            }
          >
            <Outlet />
          </AuthGate>
          <div className="auth-item mt-6 border-t border-border/70" style={stagger(4)}>
            <Disclaimer />
          </div>
        </section>
      </main>
      <Toaster />
      <DebugPanel />
      <ScrollRestoration />
    </div>
  )
}
