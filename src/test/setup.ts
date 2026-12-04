import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

/** Algunas pruebas (p. ej. las de SQL en supabase/tests) corren en Node, sin DOM. */
const hasDom = typeof window !== 'undefined'

afterEach(() => {
  if (!hasDom) return
  cleanup()
  localStorage.clear()
})

type MediaQueryListMock = Pick<
  MediaQueryList,
  'matches' | 'media' | 'onchange' | 'addEventListener' | 'removeEventListener' | 'dispatchEvent'
>

// jsdom no implementa ResizeObserver (lo usa ResponsiveContainer de Recharts).
if (hasDom && typeof window.ResizeObserver !== 'function') {
  class ResizeObserverMock {
    observe(): void {
      /* sin layout en jsdom */
    }
    unobserve(): void {
      /* sin layout en jsdom */
    }
    disconnect(): void {
      /* sin layout en jsdom */
    }
  }
  Object.defineProperty(window, 'ResizeObserver', { writable: true, value: ResizeObserverMock })
}

// jsdom no implementa matchMedia: lo simulamos en modo claro.
if (hasDom && typeof window.matchMedia !== 'function') {
  const matchMedia = (query: string): MediaQueryListMock => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  })
  Object.defineProperty(window, 'matchMedia', { writable: true, value: matchMedia })
}
