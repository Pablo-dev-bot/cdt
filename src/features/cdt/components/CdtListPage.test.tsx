import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { addDaysIso, hoyIso } from '@/domain/finance'
import { banksStore } from '@/features/banks'
import { settingsStore } from '@/features/settings'
import {
  buildSeed,
  createLocalStorage,
  createMemoryKeyValueStore,
  setStorageForTesting,
  type AppStorage,
} from '@/infrastructure/storage'
import { t } from '@/shared/i18n'
import { Toaster } from '@/shared/ui'
import { cdtStore } from '../store/cdtStore'
import { CdtListPage } from './CdtListPage'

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

function renderList(path = '/cdts') {
  const router = createMemoryRouter(
    [
      { path: '/cdts', Component: CdtListPage },
      { path: '/cdts/:id', element: <p>detalle</p> },
    ],
    { initialEntries: [path] },
  )
  render(
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>,
  )
  return { user: userEvent.setup(), router }
}

describe('CdtListPage', () => {
  it('estado vacío con llamado a la acción y carga de datos de ejemplo', async () => {
    const { user } = renderList()
    expect(await screen.findByText(t.cdt.list.empty)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: t.nav.newCdt })).toHaveAttribute('href', '/cdts/nuevo')

    await user.click(screen.getByRole('button', { name: t.settings.data.sample }))
    expect(await screen.findByText(t.settings.data.sampleLoaded)).toBeInTheDocument()
    expect(await screen.findByText('4 CDT')).toBeInTheDocument()
  })

  it('filtra por estado desde la URL y muestra estado con texto, no solo color', async () => {
    await storage.data.merge(buildSeed(hoyIso()))
    renderList('/cdts?estado=renovado')
    expect(await screen.findByText('1 CDT')).toBeInTheDocument()
    const [card] = screen.getAllByRole('listitem')
    if (!card) throw new Error('falta tarjeta')
    expect(within(card).getByText(t.cdt.estado.renovado)).toBeInTheDocument()
  })

  it('marca en ámbar los CDT que vencen pronto', async () => {
    await storage.data.merge(buildSeed(hoyIso()))
    renderList('/cdts?estado=activo')
    expect(await screen.findByText(/Vence en 5 días/)).toHaveClass('text-warn')
  })

  it('elimina un CDT tras confirmar en el diálogo', async () => {
    const bank = await storage.banks.create({
      nombre: 'Banco Uno',
      color: '#2563eb',
      tasaEA: 0.1,
      fechaActualizacionTasa: hoyIso(),
      montoMinimo: 0,
      plazosDisponibles: [180],
    })
    await storage.cdts.create({
      bankId: bank.id,
      montoInvertido: 1_000_000,
      tasaEA: 0.1,
      plazoDias: 180,
      fechaApertura: addDaysIso(hoyIso(), -10),
      periodicidadPago: 'al_vencimiento',
      baseDias: 360,
      renovacionAutomatica: false,
    })
    const { user } = renderList()

    await user.click(
      await screen.findByRole('button', { name: `Más acciones para ${bank.nombre}` }),
    )
    await user.click(screen.getByRole('menuitem', { name: t.cdt.actions.delete }))
    const dialog = screen.getByRole('dialog', { name: t.cdt.actions.confirmDeleteTitle })
    await user.click(within(dialog).getByRole('button', { name: t.cdt.actions.delete }))

    expect(await screen.findByText(t.cdt.actions.deleted)).toBeInTheDocument()
    expect(await screen.findByText(t.cdt.list.empty)).toBeInTheDocument()
    expect(await storage.cdts.list()).toEqual([])
  })

  it('el menú de acciones se cierra con Escape y devuelve el foco', async () => {
    await storage.data.merge(buildSeed(hoyIso()))
    const { user } = renderList('/cdts?estado=activo')
    const [button] = await screen.findAllByRole('button', { name: /Más acciones para/ })
    if (!button) throw new Error('falta botón')
    await user.click(button)
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(button).toHaveFocus()
  })
})
