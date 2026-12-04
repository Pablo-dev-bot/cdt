import { z } from 'zod'
import {
  crearCdt,
  calcularVencimiento,
  DomainError,
  renovarCdt,
  SETTINGS_POR_DEFECTO,
  type Bank,
  type Cdt,
  type CdtDraft,
  type ResultadoRenovacion,
  type Settings,
} from '@/domain/finance'
import { validarCdt } from '@/domain/investments'
import {
  BACKUP_APP_ID,
  BACKUP_VERSION,
  backupSchema,
  bankSchema,
  dataSnapshotSchema,
  settingsSchema,
  type DataSnapshot,
} from '@/shared/schemas'
import { StorageError } from '../errors'
import type {
  AppStorage,
  BankDraft,
  BankRepository,
  CdtRepository,
  DataRepository,
  SettingsRepository,
} from '../repositories'
import type { KeyValueStore } from './keyValueStore'

/** Clave del documento con todos los datos del usuario. */
export const LOCAL_DATA_KEY = 'invens-cdt:data'

/** Versión del documento guardado; si cambia, `leer` debe migrar. */
const LOCAL_SCHEMA_VERSION = 1

const localDocumentSchema = z
  .object({ version: z.literal(LOCAL_SCHEMA_VERSION) })
  .and(dataSnapshotSchema)

export interface LocalStorageOptions {
  store: KeyValueStore
  /** Generador de ids; por defecto `crypto.randomUUID`. */
  generateId?: () => string
  /** Reloj para `exportadoEn`; inyectable en pruebas. */
  now?: () => Date
}

function emptySnapshot(): DataSnapshot {
  return { banks: [], cdts: [], settings: { ...SETTINGS_POR_DEFECTO } }
}

function zodDetails(error: z.ZodError): string[] {
  return error.issues.map((issue) => `${issue.path.join('.') || '(raíz)'}: ${issue.message}`)
}

function byAperturaDesc(a: Cdt, b: Cdt): number {
  return b.fechaApertura.localeCompare(a.fechaApertura) || a.id.localeCompare(b.id)
}

/**
 * Proveedor local: un solo documento JSON en localStorage, validado con Zod
 * en cada lectura. Cada operación lee, modifica y escribe el documento
 * completo, así dos pestañas no se pisan con datos viejos en memoria.
 */
export function createLocalStorage({
  store,
  generateId = () => crypto.randomUUID(),
  now = () => new Date(),
}: LocalStorageOptions): AppStorage {
  function leer(): DataSnapshot {
    let raw: string | null
    try {
      raw = store.getItem(LOCAL_DATA_KEY)
    } catch (cause) {
      throw new StorageError('unavailable', 'No se pudo leer el almacenamiento local', { cause })
    }
    if (raw === null) return emptySnapshot()

    let json: unknown
    try {
      json = JSON.parse(raw)
    } catch (cause) {
      throw new StorageError('corrupt', 'Los datos guardados no son JSON válido', { cause })
    }
    const parsed = localDocumentSchema.safeParse(json)
    if (!parsed.success) {
      throw new StorageError('corrupt', 'Los datos guardados no tienen el formato esperado', {
        details: zodDetails(parsed.error),
      })
    }
    const { banks, cdts, settings } = parsed.data
    return { banks, cdts, settings }
  }

  function escribir(snapshot: DataSnapshot): void {
    try {
      store.setItem(LOCAL_DATA_KEY, JSON.stringify({ version: LOCAL_SCHEMA_VERSION, ...snapshot }))
    } catch (cause) {
      const quota = cause instanceof DOMException && cause.name === 'QuotaExceededError'
      throw new StorageError(
        quota ? 'quota' : 'unavailable',
        quota ? 'No hay espacio suficiente en el navegador' : 'No se pudo guardar',
        { cause },
      )
    }
  }

  /** Ejecuta una operación sobre el documento y lo guarda; devuelve copias. */
  function mutar<T>(fn: (snapshot: DataSnapshot) => T): T {
    const snapshot = leer()
    const result = fn(snapshot)
    escribir(snapshot)
    return structuredClone(result)
  }

  function validarBanco(draft: BankDraft, id: string): Bank {
    const parsed = bankSchema.safeParse({ ...draft, id })
    if (!parsed.success) {
      throw new StorageError('invalid_data', 'Datos de banco inválidos', {
        details: zodDetails(parsed.error),
      })
    }
    return parsed.data
  }

  function validarBorradorCdt(draft: CdtDraft, banks: readonly Bank[]): void {
    const issues = validarCdt(draft)
    if (issues.length > 0) {
      throw new StorageError('invalid_data', 'Datos de CDT inválidos', {
        details: issues.map((i) => `${i.campo}: ${i.codigo}`),
      })
    }
    if (!banks.some((b) => b.id === draft.bankId)) {
      throw new StorageError('invalid_data', `El banco "${draft.bankId}" no existe`, {
        details: ['bankId: banco_inexistente'],
      })
    }
  }

  function notFound(kind: string, id: string): StorageError {
    return new StorageError('not_found', `${kind} no encontrado: ${id}`)
  }

  const banks: BankRepository = {
    // Promise.resolve().then(...) convierte excepciones síncronas en rechazos.
    list: () => Promise.resolve().then(() => structuredClone(leer().banks)),
    get: (id) =>
      Promise.resolve().then(() => structuredClone(leer().banks.find((b) => b.id === id) ?? null)),
    create: (draft) =>
      Promise.resolve().then(() =>
        mutar((s) => {
          const bank = validarBanco(draft, generateId())
          s.banks.push(bank)
          return bank
        }),
      ),
    update: (id, draft) =>
      Promise.resolve().then(() =>
        mutar((s) => {
          const index = s.banks.findIndex((b) => b.id === id)
          if (index === -1) throw notFound('Banco', id)
          const bank = validarBanco(draft, id)
          s.banks[index] = bank
          return bank
        }),
      ),
    remove: (id) =>
      Promise.resolve().then(() => {
        mutar((s) => {
          if (!s.banks.some((b) => b.id === id)) throw notFound('Banco', id)
          const enUso = s.cdts.filter((c) => c.bankId === id).length
          if (enUso > 0) {
            throw new StorageError('conflict', `El banco tiene ${enUso} CDT asociados`, {
              details: ['bankId: banco_en_uso'],
            })
          }
          s.banks = s.banks.filter((b) => b.id !== id)
        })
      }),
  }

  const cdts: CdtRepository = {
    list: (filter = {}) =>
      Promise.resolve().then(() =>
        structuredClone(
          leer()
            .cdts.filter(
              (c) =>
                (filter.bankId === undefined || c.bankId === filter.bankId) &&
                (filter.estado === undefined || c.estado === filter.estado),
            )
            .sort(byAperturaDesc),
        ),
      ),
    get: (id) =>
      Promise.resolve().then(() => structuredClone(leer().cdts.find((c) => c.id === id) ?? null)),
    create: (draft) =>
      Promise.resolve().then(() =>
        mutar((s) => {
          validarBorradorCdt(draft, s.banks)
          const cdt = crearCdt(draft, generateId())
          s.cdts.push(cdt)
          return cdt
        }),
      ),
    update: (id, draft) =>
      Promise.resolve().then(() =>
        mutar((s) => {
          const index = s.cdts.findIndex((c) => c.id === id)
          const actual = s.cdts[index]
          if (!actual) throw notFound('CDT', id)
          validarBorradorCdt(draft, s.banks)
          const cdt: Cdt = {
            ...draft,
            id,
            estado: draft.estado ?? actual.estado,
            renovadoDesde: actual.renovadoDesde,
            fechaVencimiento: calcularVencimiento(draft.fechaApertura, draft.plazoDias),
          }
          s.cdts[index] = cdt
          return cdt
        }),
      ),
    remove: (id) =>
      Promise.resolve().then(() => {
        mutar((s) => {
          if (!s.cdts.some((c) => c.id === id)) throw notFound('CDT', id)
          s.cdts = s.cdts.filter((c) => c.id !== id)
        })
      }),
    renew: (id, opciones) =>
      Promise.resolve().then(() =>
        mutar((s) => {
          const index = s.cdts.findIndex((c) => c.id === id)
          const actual = s.cdts[index]
          if (!actual) throw notFound('CDT', id)
          let resultado: ResultadoRenovacion
          try {
            resultado = renovarCdt(actual, { ...opciones, nuevoId: generateId() })
          } catch (error) {
            if (error instanceof DomainError) {
              throw new StorageError('invalid_data', error.message, { details: [error.code] })
            }
            throw error
          }
          const { estado, id: nuevoId, fechaVencimiento, ...draftNuevo } = resultado.nuevo
          validarBorradorCdt(draftNuevo, s.banks)
          s.cdts[index] = resultado.anterior
          s.cdts.push(resultado.nuevo)
          return resultado
        }),
      ),
  }

  const settings: SettingsRepository = {
    get: () => Promise.resolve().then(() => structuredClone(leer().settings)),
    save: (value: Settings) =>
      Promise.resolve().then(() =>
        mutar((s) => {
          const parsed = settingsSchema.safeParse(value)
          if (!parsed.success) {
            throw new StorageError('invalid_data', 'Ajustes inválidos', {
              details: zodDetails(parsed.error),
            })
          }
          s.settings = parsed.data
          return parsed.data
        }),
      ),
  }

  const data: DataRepository = {
    exportAll: () =>
      Promise.resolve().then(() => ({
        app: BACKUP_APP_ID,
        version: BACKUP_VERSION,
        exportadoEn: now().toISOString(),
        ...structuredClone(leer()),
      })),
    importAll: (backup) =>
      Promise.resolve().then(() => {
        const parsed = backupSchema.safeParse(backup)
        if (!parsed.success) {
          throw new StorageError('invalid_data', 'El archivo no es un respaldo válido', {
            details: zodDetails(parsed.error),
          })
        }
        const { banks: b, cdts: c, settings: st } = parsed.data
        escribir({ banks: b, cdts: c, settings: st })
        return { banks: b.length, cdts: c.length }
      }),
    merge: (incoming) =>
      Promise.resolve().then(() =>
        mutar((s) => {
          const porId = <T extends { id: string }>(actuales: T[], nuevos: readonly T[]) => {
            const mapa = new Map(actuales.map((x) => [x.id, x]))
            for (const x of nuevos) mapa.set(x.id, x)
            return [...mapa.values()]
          }
          const merged: DataSnapshot = {
            banks: porId(s.banks, incoming.banks),
            cdts: porId(s.cdts, incoming.cdts),
            settings: s.settings,
          }
          const parsed = dataSnapshotSchema.safeParse(merged)
          if (!parsed.success) {
            throw new StorageError('invalid_data', 'Los datos a combinar no son válidos', {
              details: zodDetails(parsed.error),
            })
          }
          s.banks = parsed.data.banks
          s.cdts = parsed.data.cdts
          return { banks: incoming.banks.length, cdts: incoming.cdts.length }
        }),
      ),
    clear: () =>
      Promise.resolve().then(() => {
        try {
          store.removeItem(LOCAL_DATA_KEY)
        } catch (cause) {
          throw new StorageError('unavailable', 'No se pudieron borrar los datos', { cause })
        }
      }),
  }

  return { provider: 'local', banks, cdts, settings, data }
}
