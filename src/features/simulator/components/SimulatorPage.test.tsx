import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { registry } from '@/app/modules'
import { hoyIso } from '@/domain/finance'
import { banksStore } from '@/features/banks'
import { cdtStore } from '@/features/cdt'
import { settingsStore } from '@/features/settings'
import {
  createLocalStorage,
  createMemoryKeyValueStore,
  setStorageForTesting,
  type AppStorage,
} from '@/infrastructure/storage'
import { t } from '@/shared/i18n'
import { ModuleRegistryProvider } from '@/shared/modules'
import { SimulatorPage } from './SimulatorPage'

let storage: AppStorage

function resetStores() {
  cdtStore.setState({ items: [], status: 'idle', error: null })
  banksStore.setState({ items: [], status: 'idle', error: null })
  settingsStore.setState({ status: 'idle', error: null })
}

beforeEach(async () => {
  storage = createLocalStorage({ store: createMemoryKeyValueStore() })
  setStorageForTesting(storage)
  resetStores()
  const bank = (nombre: string, tasaEA: number, montoMinimo: number, plazos: number[]) =>
    storage.banks.create({
      nombre,
      color: '#257de0',
      tasaEA,
      fechaActualizacionTasa: hoyIso(),
      montoMinimo,
      plazosDisponibles: plazos,
    })
  await bank('Banco Uno', 0.1, 0, [180])
  await bank('Banco Dos', 0.12, 5_000_000, [180])
  await bank('Banco Tres', 0.11, 0, [90])
  await storage.settings.save({ inflacionAnual: 0.05, aporteMensual: 0, metaAhorro: 12_000_000 })
})

afterEach(() => {
  setStorageForTesting(null)
  resetStores()
})

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/simulador', Component: SimulatorPage },
      { path: '/cdts/nuevo', element: <p>formulario</p> },
    ],
    { initialEntries: [path] },
  )
  render(
    <ModuleRegistryProvider registry={registry}>
      <RouterProvider router={router} />
    </ModuleRegistryProvider>,
  )
  return { user: userEvent.setup(), router }
}

const WAIT = { timeout: 5000 }

describe('Comparar bancos', () => {
  it('clasifica por intereses netos y marca la mejor opción elegible', async () => {
    const { user } = renderAt('/simulador')
    const monto = await screen.findByLabelText(t.simulator.compare.amount, {}, WAIT)
    await user.clear(monto)
    await user.type(monto, '1000000')
    const plazo = screen.getByLabelText(t.simulator.compare.term)
    await user.clear(plazo)
    await user.type(plazo, '180')

    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(items.map((li) => within(li).getByText(/^Banco/).textContent)).toEqual([
      'Banco Dos',
      'Banco Tres',
      'Banco Uno',
    ])
    const [dos, tres, uno] = items
    if (!dos || !tres || !uno) throw new Error('faltan opciones')
    // Banco Dos rinde más pero exige $5.000.000: la mejor elegible es Banco Tres.
    expect(within(dos).getByText('Mínimo $5.000.000')).toBeInTheDocument()
    expect(within(tres).getByText(t.simulator.compare.best)).toBeInTheDocument()
    expect(within(tres).getByText(t.simulator.compare.termNotOffered)).toBeInTheDocument()
    // Caso oficial en Banco Uno.
    expect(within(uno).getByText('+$46.857')).toBeInTheDocument()

    const crear = within(uno).getByRole('link', {
      name: /Crear CDT con Banco Uno/,
    })
    expect(crear.getAttribute('href')).toMatch(
      /^\/cdts\/nuevo\?banco=.+&monto=1000000&plazo=180&periodicidad=al_vencimiento&base=360$/,
    )
  })

  it('avisa si los datos no son válidos', async () => {
    const { user } = renderAt('/simulador')
    const plazo = await screen.findByLabelText(t.simulator.compare.term, {}, WAIT)
    await user.clear(plazo)
    expect(screen.getByRole('alert')).toHaveTextContent(t.simulator.compare.invalid)
  })
})

describe('Plan de ahorro', () => {
  it('pestañas accesibles con teclado y estado en la URL', async () => {
    const { user, router } = renderAt('/simulador')
    const comparar = await screen.findByRole('tab', { name: t.simulator.compareTab }, WAIT)
    expect(comparar).toHaveAttribute('aria-selected', 'true')
    comparar.focus()
    await user.keyboard('{ArrowRight}')
    const plan = screen.getByRole('tab', { name: t.simulator.planTab })
    expect(plan).toHaveAttribute('aria-selected', 'true')
    expect(plan).toHaveFocus()
    expect(router.state.location.search).toBe('?vista=plan')
  })

  it('calcula el plan y cuándo se alcanza la meta', async () => {
    const { user } = renderAt('/simulador?vista=plan')
    const aporte = await screen.findByLabelText(t.simulator.plan.contribution, {}, WAIT)
    await user.type(aporte, '1000000')
    const tasa = screen.getByLabelText(t.simulator.plan.rate)
    await user.clear(tasa)
    await user.type(tasa, '0')

    const final = screen.getByText(t.simulator.plan.finalBalance).closest('section')
    if (!final) throw new Error('falta la tarjeta de saldo final')
    // Sin tasa: 60 aportes de $1.000.000 en 5 años.
    expect(within(final).getByText('$60.000.000')).toBeInTheDocument()
    expect(screen.getByText(/Alcanzas tu meta de \$12\.000\.000 en 1 año/)).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: t.simulator.plan.chartTitle }, WAIT),
    ).toBeInTheDocument()
  })
})
