import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { authStore } from '@/features/auth'
import { setAuthForTesting, type AuthService } from '@/infrastructure/auth'
import type * as Config from '@/shared/config'
import { t } from '@/shared/i18n'
import { ModuleRegistryProvider } from '@/shared/modules'

// Con un proveedor remoto la autenticación está activa (y /ingresar existe).
vi.mock('@/shared/config', async (importOriginal) => {
  const original = await importOriginal<typeof Config>()
  return { ...original, featureFlags: { ...original.featureFlags, auth: true } }
})

const signedOut: AuthService = {
  getUser: () => Promise.resolve(null),
  onChange: () => () => undefined,
  signIn: () => Promise.reject(new Error('no usado')),
  signUp: () => Promise.reject(new Error('no usado')),
  signOut: () => Promise.resolve(),
}

afterEach(() => {
  setAuthForTesting(undefined)
  authStore.setState({ status: 'disabled', user: null, error: null })
})

async function renderAt(path: string) {
  const { registry } = await import('../modules')
  const { buildRoutes } = await import('../router')
  setAuthForTesting(signedOut)
  authStore.setState({ status: 'loading', user: null, error: null })
  const router = createMemoryRouter(buildRoutes(registry), { initialEntries: [path] })
  render(
    <ModuleRegistryProvider registry={registry}>
      <RouterProvider router={router} />
    </ModuleRegistryProvider>,
  )
  return router
}

describe('Pantalla de ingreso', () => {
  it('muestra solo la marca y la caja de acceso, sin navegación', async () => {
    const router = await renderAt('/cdts')
    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: t.pages.signIn.title },
        { timeout: 15_000 },
      ),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/ingresar')
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.getByText(t.app.name)).toBeInTheDocument()
    expect(screen.getByText(t.app.disclaimer)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /tema/i })).toBeInTheDocument()
  }, 20_000)
})
