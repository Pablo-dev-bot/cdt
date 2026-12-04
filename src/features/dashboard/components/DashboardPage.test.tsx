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
  buildSeed,
  createLocalStorage,
  createMemoryKeyValueStore,
  setStorageForTesting,
  type AppStorage,
} from '@/infrastructure/storage'
import { t } from '@/shared/i18n'
import { ModuleRegistryProvider } from '@/shared/modules'
import { DashboardPage } from './DashboardPage'

let storage: AppStorage

function resetStores() {
  cdtStore.setState({ items: [], status: 'idle', error: null })
  banksStore.setState({ items: [], status: 'idle', error: null })
  settingsStore.setState({ status: 'idle', error: null })
}

beforeEach(() => {
  storage = createLocalStorage({ store: createMemoryKeyValueStore() })
  setStorageForTesting(storage)
  resetStores()
})

afterEach(() => {
  setStorageForTesting(null)
  resetStores()
})

function renderDashboard() {
  const router = createMemoryRouter([{ path: '/', Component: DashboardPage }])
  render(
    <ModuleRegistryProvider registry={registry}>
      <RouterProvider router={router} />
    </ModuleRegistryProvider>,
  )
}

const WAIT = { timeout: 15_000 }

describe('DashboardPage (registro real de módulos)', () => {
  it('sin CDT muestra la bienvenida con llamado a la acción', async () => {
    renderDashboard()
    expect(await screen.findByText(t.dashboard.onboardingTitle, {}, WAIT)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: t.settings.data.sample })).toBeInTheDocument()
  })

  it('con datos renderiza los widgets registrados: alertas, KPIs y gráficas con tabla', async () => {
    await storage.data.merge(buildSeed(hoyIso()))
    await storage.settings.save({ inflacionAnual: 0.05, aporteMensual: 500_000, metaAhorro: 0 })
    renderDashboard()

    expect(await screen.findByText(t.dashboard.hero.label, {}, WAIT)).toBeInTheDocument()
    // Capital activo del ejemplo: CDT renovado + mensual + reciente.
    expect(screen.getByText('$18.104.648')).toBeInTheDocument()

    const alertas = await screen.findByRole('region', { name: t.dashboard.alerts.title }, WAIT)
    expect(within(alertas).getByText(/vence en 5 días/)).toBeInTheDocument()
    expect(within(alertas).getByText(/Banco Ejemplo C no se actualiza/)).toBeInTheDocument()

    for (const title of [
      t.dashboard.charts.byBank.title,
      t.dashboard.charts.rates.title,
      t.dashboard.charts.maturities.title,
      t.dashboard.charts.growth.title,
    ]) {
      expect(await screen.findByRole('heading', { name: title }, WAIT)).toBeInTheDocument()
    }

    const user = userEvent.setup()
    const banco = screen.getByRole('region', { name: t.dashboard.charts.byBank.title })
    await user.click(within(banco).getByText(t.charts.viewTable))
    const tabla = within(banco).getByRole('table', { name: t.dashboard.charts.byBank.title })
    expect(within(tabla).getByRole('rowheader', { name: 'Banco Ejemplo B' })).toBeVisible()
    // Carga diferida de widgets y Recharts: la primera transformación es lenta en CI.
  }, 20_000)
})
