import { z } from 'zod'
import type { Bank, Cdt, Settings } from '../../domain/finance'
import { bankSchema, cdtSchema, settingsSchema } from './entities'

/** Versión del formato de respaldo. Subirla exige una migración en `migrarRespaldo`. */
export const BACKUP_VERSION = 1
export const BACKUP_APP_ID = 'invens-cdt'

/** Todos los datos del usuario: respaldo JSON y documento de localStorage. */
export interface DataSnapshot {
  banks: Bank[]
  cdts: Cdt[]
  settings: Settings
}

export interface Backup extends DataSnapshot {
  app: typeof BACKUP_APP_ID
  version: typeof BACKUP_VERSION
  /** Fecha y hora ISO 8601 de la exportación. */
  exportadoEn: string
}

export const dataSnapshotSchema = z
  .object({
    banks: z.array(bankSchema),
    cdts: z.array(cdtSchema),
    settings: settingsSchema,
  })
  .superRefine((data, ctx) => {
    const bankIds = new Set<string>()
    data.banks.forEach((b, i) => {
      if (bankIds.has(b.id)) {
        ctx.addIssue({ code: 'custom', path: ['banks', i, 'id'], message: 'Id de banco duplicado' })
      }
      bankIds.add(b.id)
    })
    const cdtIds = new Set<string>()
    data.cdts.forEach((c, i) => {
      if (cdtIds.has(c.id)) {
        ctx.addIssue({ code: 'custom', path: ['cdts', i, 'id'], message: 'Id de CDT duplicado' })
      }
      cdtIds.add(c.id)
      if (!bankIds.has(c.bankId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['cdts', i, 'bankId'],
          message: `El CDT referencia un banco inexistente: ${c.bankId}`,
        })
      }
    })
  }) satisfies z.ZodType<DataSnapshot>

export const backupSchema = z
  .object({
    app: z.literal(BACKUP_APP_ID),
    version: z.literal(BACKUP_VERSION),
    exportadoEn: z.iso.datetime({ offset: true }),
  })
  .and(dataSnapshotSchema) satisfies z.ZodType<Backup>
