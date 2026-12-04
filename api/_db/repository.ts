import { and, asc, desc, eq, getTableColumns, inArray, sql, type SQL } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import { z } from 'zod'
import {
  calcularVencimiento,
  crearCdt,
  DomainError,
  renovarCdt,
  SETTINGS_POR_DEFECTO,
  type Bank,
  type Cdt,
  type CdtDraft,
  type ResultadoRenovacion,
} from '../../src/domain/finance'
import { validarCdt } from '../../src/domain/investments'
import { StorageError } from '../../src/infrastructure/storage/errors'
import type { AppStorage, BankDraft } from '../../src/infrastructure/storage/repositories'
import {
  bankFromRow,
  cdtFromRow,
  fromDbError,
  rateToPct,
  settingsFromRow,
} from '../../src/infrastructure/storage/sql/rows'
import {
  BACKUP_APP_ID,
  BACKUP_VERSION,
  backupSchema,
  bankSchema,
  cdtSchema,
  settingsSchema,
} from '../../src/shared/schemas'
import * as schema from './schema'

const { banks, cdts, userSettings } = schema

export type Db<T extends PgQueryResultHKT = PgQueryResultHKT> = PgDatabase<T, typeof schema>

type BankSelect = typeof banks.$inferSelect
type CdtSelect = typeof cdts.$inferSelect
type SettingsSelect = typeof userSettings.$inferSelect

function zodDetails(error: z.ZodError): string[] {
  return error.issues.map((issue) => `${issue.path.join('.') || '(raíz)'}: ${issue.message}`)
}

/** Código de PostgreSQL de un error de Drizzle (que envuelve el original en `cause`). */
function pgCode(error: unknown): string | undefined {
  for (let e: unknown = error, i = 0; e && i < 3; i++) {
    if (typeof e === 'object' && 'code' in e && typeof e.code === 'string') return e.code
    e = typeof e === 'object' && 'cause' in e ? e.cause : undefined
  }
  return undefined
}

function toStorage(
  error: unknown,
  overrides?: Partial<Record<string, StorageError>>,
): StorageError {
  if (error instanceof StorageError) return error
  const message = error instanceof Error ? error.message : String(error)
  return fromDbError({ code: pgCode(error), message }, overrides)
}

const bankInUse = new StorageError('conflict', 'El banco tiene CDT asociados', {
  details: ['bankId: banco_en_uso'],
})
const bankMissing = new StorageError('invalid_data', 'El banco no existe', {
  details: ['bankId: banco_inexistente'],
})

// Filas de Drizzle (camelCase) → dominio, reutilizando los mapeos/validaciones SQL compartidos.
const bankOut = (r: BankSelect): Bank =>
  bankFromRow({
    user_id: r.userId,
    id: r.id,
    nombre: r.nombre,
    color: r.color,
    tasa_ea: r.tasaEa,
    fecha_actualizacion_tasa: r.fechaActualizacionTasa,
    monto_minimo: r.montoMinimo,
    plazos_disponibles: r.plazosDisponibles,
    created_at: '',
    updated_at: '',
  })

const cdtOut = (r: CdtSelect): Cdt =>
  cdtFromRow({
    user_id: r.userId,
    id: r.id,
    bank_id: r.bankId,
    monto_invertido: r.montoInvertido,
    tasa_ea: r.tasaEa,
    plazo_dias: r.plazoDias,
    fecha_apertura: r.fechaApertura,
    fecha_vencimiento: r.fechaVencimiento,
    periodicidad_pago: r.periodicidadPago,
    base_dias: r.baseDias,
    estado: r.estado,
    renovacion_automatica: r.renovacionAutomatica,
    renovado_desde: r.renovadoDesde,
    notas: r.notas,
    created_at: '',
    updated_at: '',
  })

const settingsOut = (r: SettingsSelect) =>
  settingsFromRow({
    user_id: r.userId,
    inflacion_anual: r.inflacionAnual,
    aporte_mensual: r.aporteMensual,
    meta_ahorro: r.metaAhorro,
    updated_at: '',
  })

const bankIn = (userId: string, b: Bank) => ({
  userId,
  id: b.id,
  nombre: b.nombre,
  color: b.color,
  tasaEa: rateToPct(b.tasaEA),
  fechaActualizacionTasa: b.fechaActualizacionTasa,
  montoMinimo: b.montoMinimo,
  plazosDisponibles: b.plazosDisponibles,
})

const cdtIn = (userId: string, c: Cdt) => ({
  userId,
  id: c.id,
  bankId: c.bankId,
  montoInvertido: c.montoInvertido,
  tasaEa: rateToPct(c.tasaEA),
  plazoDias: c.plazoDias,
  fechaApertura: c.fechaApertura,
  fechaVencimiento: c.fechaVencimiento,
  periodicidadPago: c.periodicidadPago,
  baseDias: c.baseDias,
  estado: c.estado,
  renovacionAutomatica: c.renovacionAutomatica,
  renovadoDesde: c.renovadoDesde ?? null,
  notas: c.notas ?? null,
})

/**
 * `SET col = excluded.col` para todas las columnas de datos (no las llaves ni las
 * marcas de tiempo): en un upsert en bloque cada fila toma sus propios valores.
 */
function excludedSet(table: PgTable): Record<string, SQL> {
  const skip = new Set(['userId', 'id', 'createdAt', 'updatedAt'])
  return Object.fromEntries(
    Object.entries(getTableColumns(table))
      .filter(([key]) => !skip.has(key))
      .map(([key, column]) => [key, sql.raw(`excluded."${column.name}"`)]),
  )
}

export interface ServerStorageOptions {
  generateId?: () => string
  now?: () => Date
}

/**
 * Repositorio del servidor (Neon/Drizzle) para UN usuario. Cada consulta
 * filtra por `userId` (que viene del token verificado, nunca del cliente),
 * así un usuario no puede leer ni modificar datos de otro.
 */
export function createServerStorage<T extends PgQueryResultHKT>(
  db: Db<T>,
  userId: string,
  { generateId = () => crypto.randomUUID(), now = () => new Date() }: ServerStorageOptions = {},
): AppStorage {
  const ownBank = (id: string) => and(eq(banks.userId, userId), eq(banks.id, id))
  const ownCdt = (id: string) => and(eq(cdts.userId, userId), eq(cdts.id, id))

  function validarBanco(draft: BankDraft, id: string): Bank {
    const parsed = bankSchema.safeParse({ ...draft, id })
    if (!parsed.success) {
      throw new StorageError('invalid_data', 'Datos de banco inválidos', {
        details: zodDetails(parsed.error),
      })
    }
    return parsed.data
  }

  function validarBorradorCdt(draft: CdtDraft): void {
    const issues = validarCdt(draft)
    if (issues.length > 0) {
      throw new StorageError('invalid_data', 'Datos de CDT inválidos', {
        details: issues.map((i) => `${i.campo}: ${i.codigo}`),
      })
    }
  }

  async function run<R>(fn: () => Promise<R>, overrides?: Partial<Record<string, StorageError>>) {
    try {
      return await fn()
    } catch (error) {
      throw toStorage(error, overrides)
    }
  }

  async function getCdt(id: string): Promise<Cdt | null> {
    const [row] = await db.select().from(cdts).where(ownCdt(id)).limit(1)
    return row ? cdtOut(row) : null
  }

  async function listBanks(): Promise<Bank[]> {
    const rows = await db
      .select()
      .from(banks)
      .where(eq(banks.userId, userId))
      .orderBy(asc(banks.nombre))
    return rows.map(bankOut)
  }

  async function listCdts(
    filter: { bankId?: string; estado?: Cdt['estado'] } = {},
  ): Promise<Cdt[]> {
    const conditions: SQL[] = [eq(cdts.userId, userId)]
    if (filter.bankId !== undefined) conditions.push(eq(cdts.bankId, filter.bankId))
    if (filter.estado !== undefined) conditions.push(eq(cdts.estado, filter.estado))
    const rows = await db
      .select()
      .from(cdts)
      .where(and(...conditions))
      .orderBy(desc(cdts.fechaApertura), asc(cdts.id))
    return rows.map(cdtOut)
  }

  async function getSettings() {
    const [row] = await db.select().from(userSettings).where(eq(userSettings.userId, userId))
    return row ? settingsOut(row) : { ...SETTINGS_POR_DEFECTO }
  }

  return {
    provider: 'neon',
    banks: {
      list: () => run(listBanks),
      get: (id) =>
        run(async () => {
          const [row] = await db.select().from(banks).where(ownBank(id)).limit(1)
          return row ? bankOut(row) : null
        }),
      create: (draft) =>
        run(async () => {
          const bank = validarBanco(draft, generateId())
          const [row] = await db.insert(banks).values(bankIn(userId, bank)).returning()
          if (!row) throw new StorageError('unavailable', 'No se guardó el banco')
          return bankOut(row)
        }),
      update: (id, draft) =>
        run(async () => {
          const bank = validarBanco(draft, id)
          const { userId: _u, id: _i, ...values } = bankIn(userId, bank)
          const [row] = await db.update(banks).set(values).where(ownBank(id)).returning()
          if (!row) throw new StorageError('not_found', `Banco no encontrado: ${id}`)
          return bankOut(row)
        }),
      remove: (id) =>
        run(
          async () => {
            const rows = await db.delete(banks).where(ownBank(id)).returning({ id: banks.id })
            if (rows.length === 0) throw new StorageError('not_found', `Banco no encontrado: ${id}`)
          },
          { '23001': bankInUse, '23503': bankInUse },
        ),
    },
    cdts: {
      list: (filter) => run(() => listCdts(filter)),
      get: (id) => run(() => getCdt(id)),
      create: (draft) =>
        run(
          async () => {
            validarBorradorCdt(draft)
            const cdt = crearCdt(draft, generateId())
            const [row] = await db.insert(cdts).values(cdtIn(userId, cdt)).returning()
            if (!row) throw new StorageError('unavailable', 'No se guardó el CDT')
            return cdtOut(row)
          },
          { '23503': bankMissing },
        ),
      update: (id, draft) =>
        run(
          async () => {
            const actual = await getCdt(id)
            if (!actual) throw new StorageError('not_found', `CDT no encontrado: ${id}`)
            validarBorradorCdt(draft)
            const cdt: Cdt = {
              ...draft,
              id,
              estado: draft.estado ?? actual.estado,
              fechaVencimiento: calcularVencimiento(draft.fechaApertura, draft.plazoDias),
              ...(actual.renovadoDesde ? { renovadoDesde: actual.renovadoDesde } : {}),
            }
            const { userId: _u, id: _i, ...values } = cdtIn(userId, cdt)
            const [row] = await db.update(cdts).set(values).where(ownCdt(id)).returning()
            if (!row) throw new StorageError('not_found', `CDT no encontrado: ${id}`)
            return cdtOut(row)
          },
          { '23503': bankMissing },
        ),
      remove: (id) =>
        run(async () => {
          const rows = await db.delete(cdts).where(ownCdt(id)).returning({ id: cdts.id })
          if (rows.length === 0) throw new StorageError('not_found', `CDT no encontrado: ${id}`)
        }),
      renew: (id, opciones) =>
        run(() =>
          db.transaction(async (tx) => {
            const [row] = await tx.select().from(cdts).where(ownCdt(id)).limit(1).for('update')
            if (!row) throw new StorageError('not_found', `CDT no encontrado: ${id}`)
            const actual = cdtOut(row)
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
            validarBorradorCdt(draftNuevo)
            await tx
              .update(cdts)
              .set({ estado: 'renovado' })
              .where(and(ownCdt(id), inArray(cdts.estado, ['activo', 'vencido'])))
            await tx.insert(cdts).values(cdtIn(userId, resultado.nuevo))
            return resultado
          }),
        ),
    },
    settings: {
      get: () => run(getSettings),
      save: (value) =>
        run(async () => {
          const parsed = settingsSchema.safeParse(value)
          if (!parsed.success) {
            throw new StorageError('invalid_data', 'Ajustes inválidos', {
              details: zodDetails(parsed.error),
            })
          }
          const values = {
            inflacionAnual: rateToPct(parsed.data.inflacionAnual),
            aporteMensual: parsed.data.aporteMensual,
            metaAhorro: parsed.data.metaAhorro,
          }
          const [row] = await db
            .insert(userSettings)
            .values({ userId, ...values })
            .onConflictDoUpdate({ target: userSettings.userId, set: values })
            .returning()
          if (!row) throw new StorageError('unavailable', 'No se guardaron los ajustes')
          return settingsOut(row)
        }),
    },
    data: {
      exportAll: () =>
        run(async () => ({
          app: BACKUP_APP_ID,
          version: BACKUP_VERSION,
          exportadoEn: now().toISOString(),
          banks: await listBanks(),
          cdts: await listCdts(),
          settings: await getSettings(),
        })),
      importAll: (backup) =>
        run(async () => {
          const parsed = backupSchema.safeParse(backup)
          if (!parsed.success) {
            throw new StorageError('invalid_data', 'El archivo no es un respaldo válido', {
              details: zodDetails(parsed.error),
            })
          }
          const { banks: b, cdts: c, settings: s } = parsed.data
          await db.transaction(async (tx) => {
            await tx.delete(cdts).where(eq(cdts.userId, userId))
            await tx.delete(banks).where(eq(banks.userId, userId))
            await tx.delete(userSettings).where(eq(userSettings.userId, userId))
            if (b.length > 0) await tx.insert(banks).values(b.map((x) => bankIn(userId, x)))
            if (c.length > 0) await tx.insert(cdts).values(c.map((x) => cdtIn(userId, x)))
            await tx.insert(userSettings).values({
              userId,
              inflacionAnual: rateToPct(s.inflacionAnual),
              aporteMensual: s.aporteMensual,
              metaAhorro: s.metaAhorro,
            })
          })
          return { banks: b.length, cdts: c.length }
        }),
      merge: (incoming) =>
        run(
          async () => {
            const parsed = z
              .object({ banks: z.array(bankSchema), cdts: z.array(cdtSchema) })
              .safeParse(incoming)
            if (!parsed.success) {
              throw new StorageError('invalid_data', 'Los datos a combinar no son válidos', {
                details: zodDetails(parsed.error),
              })
            }
            const { banks: b, cdts: c } = parsed.data
            // Dos consultas en bloque (bancos primero, por la llave foránea) en vez de una por fila.
            await db.transaction(async (tx) => {
              if (b.length > 0) {
                await tx
                  .insert(banks)
                  .values(b.map((x) => bankIn(userId, x)))
                  .onConflictDoUpdate({ target: [banks.userId, banks.id], set: excludedSet(banks) })
              }
              if (c.length > 0) {
                await tx
                  .insert(cdts)
                  .values(c.map((x) => cdtIn(userId, x)))
                  .onConflictDoUpdate({ target: [cdts.userId, cdts.id], set: excludedSet(cdts) })
              }
            })
            return { banks: b.length, cdts: c.length }
          },
          { '23503': bankMissing },
        ),
      clear: () =>
        run(async () => {
          await db.transaction(async (tx) => {
            await tx.delete(cdts).where(eq(cdts.userId, userId))
            await tx.delete(banks).where(eq(banks.userId, userId))
            await tx.delete(userSettings).where(eq(userSettings.userId, userId))
          })
        }),
    },
  }
}
