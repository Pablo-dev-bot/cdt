import { banksStore } from '@/features/banks'
import { cdtStore } from '@/features/cdt'
import { hoyIso, SETTINGS_POR_DEFECTO, type Bank, type Cdt, type IsoDate } from '@/domain/finance'
import {
  buildSeed,
  getStorage,
  toStorageError,
  type DataRepository,
  type ImportResult,
} from '@/infrastructure/storage'
import type { Backup } from '@/shared/schemas'
import { settingsStore } from './settingsStore'

/** Recarga todos los stores después de un cambio masivo de datos. */
export async function reloadAll(): Promise<void> {
  await Promise.all([
    cdtStore.getState().load({ force: true }),
    banksStore.getState().load({ force: true }),
    settingsStore.getState().load({ force: true }),
  ])
}

/**
 * Acciones sobre todos los datos (respaldo, importación, ejemplo, borrado).
 * Reciben el repositorio para poder probarse sin el proveedor global.
 */
export function createDataActions(getRepo: () => DataRepository, reload = reloadAll) {
  async function run<T>(fn: (repo: DataRepository) => Promise<T>, recargar: boolean) {
    try {
      const result = await fn(getRepo())
      if (recargar) await reload()
      return result
    } catch (error) {
      throw toStorageError(error)
    }
  }

  return {
    exportBackup: (): Promise<Backup> => run((repo) => repo.exportAll(), false),
    /** Reemplaza todos los datos. `backup` es el JSON leído del archivo, sin validar. */
    importBackup: (backup: unknown): Promise<ImportResult> =>
      run((repo) => repo.importAll(backup), true),
    /** Agrega los 3 bancos y 4 CDT de ejemplo sin borrar los datos del usuario. */
    loadSampleData: (hoy: IsoDate = hoyIso()): Promise<ImportResult> =>
      run((repo) => repo.merge(buildSeed(hoy)), true),
    clearAll: (): Promise<void> => run((repo) => repo.clear(), true),
  }
}

export const dataActions = createDataActions(() => getStorage().data)

/**
 * Vacía todos los stores (al cerrar sesión o cambiar de usuario), para que
 * nadie vea datos de la sesión anterior. Quedan en 'idle' y recargan al usarse.
 */
export function resetAll(): void {
  cdtStore.setState({ items: [], status: 'idle', error: null })
  banksStore.setState({ items: [], status: 'idle', error: null })
  settingsStore.setState({ settings: { ...SETTINGS_POR_DEFECTO }, status: 'idle', error: null })
}

/** Sube a la cuenta los bancos y CDT indicados (los de este navegador que faltan; no se borran de aquí). */
export async function uploadBrowserData(data: {
  banks: Bank[]
  cdts: Cdt[]
}): Promise<ImportResult> {
  try {
    const result = await getStorage().data.merge(data)
    await reloadAll()
    return result
  } catch (error) {
    throw toStorageError(error)
  }
}
