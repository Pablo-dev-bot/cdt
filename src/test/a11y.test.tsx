import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { registry } from '@/app/modules'
import { buildRoutes } from '@/app/router'
import { hoyIso } from '@/domain/finance'
import { banksStore } from '@/features/banks'
import { cdtStore } from '@/features/cdt'
import { settingsStore } from '@/features/settings'
import {
  buildSeed,
  createLocalStorage,
  createMemoryKeyValueStore,
  setStorageForTesting,
} from '@/infrastructure/storage'
import { ModuleRegistryProvider } from '@/shared/modules'

/**
 * Auditoría automática de accesibilidad (axe-core, reglas WCAG 2.x A/AA) de
 * cada pantalla con datos de ejemplo. jsdom no calcula colores ni layout, así
 * que el contraste se valida aparte (contrast.test.ts) y en el navegador.
 */

function resetStores() {
  cdtStore.setState({ items: [], status: 'idle', error: null })
  banksStore.setState({ items: [], status: 'idle', error: null })
  settingsStore.setState({ status: 'idle', error: null })
}

beforeAll(async () => {
  const storage = createLocalStorage({ store: createMemoryKeyValueStore() })
  await storage.data.merge(buildSeed(hoyIso()))
  await storage.settings.save({
    inflacionAnual: 0.052,
    aporteMensual: 1_000_000,
    metaAhorro: 50_000_000,
  })
  setStorageForTesting(storage)
  resetStores()
})

afterAll(() => {
  setStorageForTesting(null)
  resetStores()
})

async function audit(path: string, ready: () => Promise<unknown>) {
  const router = createMemoryRouter(buildRoutes(registry), { initialEntries: [path] })
  const { container, unmount } = render(
    <ModuleRegistryProvider registry={registry}>
      <RouterProvider router={router} />
    </ModuleRegistryProvider>,
  )
  await ready()
  const results = await axe.run(container, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: {
      // jsdom no calcula colores: el contraste se prueba en contrast.test.ts.
      'color-contrast': { enabled: false },
      // Se audita el contenido renderizado dentro de un contenedor de prueba.
      region: { enabled: false },
    },
  })
  unmount()
  return results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 3).map((n) => n.html.slice(0, 120)),
  }))
}

const WAIT = { timeout: 15_000 }
const heading = (name: string | RegExp) => () =>
  screen.findByRole('heading', { level: 1, name }, WAIT)

const pages: [string, () => Promise<unknown>][] = [
  ['/', () => screen.findByText('Capital invertido', {}, WAIT)],
  ['/cdts', () => screen.findByText(/4 CDT/, {}, WAIT)],
  ['/cdts/nuevo', () => screen.findByLabelText('Monto invertido', {}, WAIT)],
  ['/cdts/ejemplo-cdt-2', () => screen.findByText('Historial de renovaciones', {}, WAIT)],
  ['/cdts/ejemplo-cdt-2/renovar', () => screen.findByLabelText('Nueva tasa E.A. (%)', {}, WAIT)],
  ['/bancos', () => screen.findByText('Banco Ejemplo A', {}, WAIT)],
  ['/bancos/nuevo', () => screen.findByLabelText('Nombre', {}, WAIT)],
  ['/ajustes', () => screen.findByLabelText('Inflación anual (%)', {}, WAIT)],
  ['/simulador', () => screen.findAllByRole('link', { name: /Crear CDT con/ }, WAIT)],
  ['/simulador?vista=plan', () => screen.findByText('Saldo final', {}, WAIT)],
  ['/no-existe', heading(/./)],
]

describe('Accesibilidad (axe, WCAG A/AA)', () => {
  it.each(pages)(
    '%s no tiene violaciones',
    async (path, ready) => {
      expect(await audit(path, ready)).toEqual([])
    },
    30_000,
  )
})

describe('Accesibilidad de componentes superpuestos', () => {
  it('menú de acciones y diálogo de confirmación abiertos', async () => {
    const router = createMemoryRouter(buildRoutes(registry), { initialEntries: ['/cdts'] })
    render(
      <ModuleRegistryProvider registry={registry}>
        <RouterProvider router={router} />
      </ModuleRegistryProvider>,
    )
    const user = userEvent.setup()
    const [menuButton] = await screen.findAllByRole('button', { name: /Más acciones para/ }, WAIT)
    if (!menuButton) throw new Error('falta el menú')
    await user.click(menuButton)
    const menu = screen.getByRole('menu')
    const menuResults = await axe.run(menu, { rules: { region: { enabled: false } } })
    expect(menuResults.violations.map((v) => v.id)).toEqual([])

    await user.click(within(menu).getByRole('menuitem', { name: 'Eliminar' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    // El foco entra al diálogo.
    expect(dialog.contains(document.activeElement)).toBe(true)
    const dialogResults = await axe.run(dialog, {
      rules: { region: { enabled: false }, 'color-contrast': { enabled: false } },
    })
    expect(dialogResults.violations.map((v) => v.id)).toEqual([])
  }, 30_000)
})
