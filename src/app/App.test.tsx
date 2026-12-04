import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { t } from '@/shared/i18n'
import { ModuleRegistryProvider } from '@/shared/modules'
import { registry } from './modules'
import { buildRoutes } from './router'

function renderAt(path: string) {
  const router = createMemoryRouter(buildRoutes(registry), { initialEntries: [path] })
  render(
    <ModuleRegistryProvider registry={registry}>
      <RouterProvider router={router} />
    </ModuleRegistryProvider>,
  )
  return router
}

describe('App shell', () => {
  it('muestra el dashboard, la navegación y el disclaimer', async () => {
    renderAt('/')
    expect(
      await screen.findByRole('heading', { level: 1, name: t.pages.dashboard.title }),
    ).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: t.app.mainNavigation })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: t.app.bottomNavigation })).toBeInTheDocument()
    expect(screen.getByText(t.app.disclaimer)).toBeInTheDocument()
  })

  it('navega a Mis CDT desde el menú', async () => {
    const user = userEvent.setup()
    renderAt('/')
    const [sideNav] = await screen.findAllByRole('navigation', { name: t.app.mainNavigation })
    if (!sideNav) throw new Error('Falta la navegación')
    await user.click(within(sideNav).getByRole('link', { name: t.nav.cdts }))
    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: t.pages.cdts.title },
        { timeout: 15_000 },
      ),
    ).toBeInTheDocument()
  }, 20_000)

  it('muestra la página 404 en rutas desconocidas', async () => {
    renderAt('/no-existe')
    expect(await screen.findByText(t.pages.notFound.title)).toBeInTheDocument()
  })

  it('alterna el tema oscuro desde la barra', async () => {
    const user = userEvent.setup()
    renderAt('/')
    const [toggle] = await screen.findAllByRole('button', { name: t.theme.dark })
    if (!toggle) throw new Error('Falta el botón de tema')
    await user.click(toggle)
    expect(document.documentElement).toHaveClass('dark')
  })
})
