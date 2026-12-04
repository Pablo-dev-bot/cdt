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
} from '@/domain/finance'
import { validarCdt } from '@/domain/investments'
import {
  BACKUP_APP_ID,
  BACKUP_VERSION,
  backupSchema,
  bankSchema,
  cdtSchema,
  settingsSchema,
} from '@/shared/schemas'
import { z } from 'zod'
import { getSupabaseClient, type AppSupabaseClient } from '../../supabase/client'
import { StorageError } from '../errors'
import type {
  AppStorage,
  BankDraft,
  BankRepository,
  CdtRepository,
  DataRepository,
  SettingsRepository,
} from '../repositories'
import {
  bankFromRow,
  bankToRow,
  cdtFromRow,
  cdtToRow,
  fromDbError,
  settingsFromRow,
  settingsToRow,
  type DbErrorLike,
} from '../sql/rows'

export interface SupabaseStorageOptions {
  client?: AppSupabaseClient
  generateId?: () => string
  now?: () => Date
}

function zodDetails(error: z.ZodError): string[] {
  return error.issues.map((issue) => `${issue.path.join('.') || '(raíz)'}: ${issue.message}`)
}

function check(error: DbErrorLike | null, overrides?: Partial<Record<string, StorageError>>): void {
  if (error) throw fromDbError(error, overrides)
}

const bankInUse = new StorageError('conflict', 'El banco tiene CDT asociados', {
  details: ['bankId: banco_en_uso'],
})
const bankMissing = new StorageError('invalid_data', 'El banco no existe', {
  details: ['bankId: banco_inexistente'],
})

/**
 * Proveedor Supabase: PostgreSQL + RLS. El frontend habla directo con la base
 * vía supabase-js; RLS garantiza que cada usuario solo vea sus filas.
 * Valida igual que el proveedor local (Zod + reglas del dominio) antes de
 * escribir, y la base vuelve a validar con sus restricciones.
 */
export function createSupabaseStorage({
  client = getSupabaseClient(),
  generateId = () => crypto.randomUUID(),
  now = () => new Date(),
}: SupabaseStorageOptions = {}): AppStorage {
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

  async function getCdt(id: string): Promise<Cdt | null> {
    const { data, error } = await client.from('cdts').select('*').eq('id', id).maybeSingle()
    check(error)
    return data ? cdtFromRow(data) : null
  }

  async function userId(): Promise<string> {
    const { data } = await client.auth.getSession()
    const id = data.session?.user.id
    if (!id) throw new StorageError('unauthorized', 'No hay una sesión activa')
    return id
  }

  const banks: BankRepository = {
    list: async () => {
      const { data, error } = await client.from('banks').select('*').order('nombre')
      check(error)
      return (data ?? []).map(bankFromRow)
    },
    get: async (id) => {
      const { data, error } = await client.from('banks').select('*').eq('id', id).maybeSingle()
      check(error)
      return data ? bankFromRow(data) : null
    },
    create: async (draft) => {
      const bank = validarBanco(draft, generateId())
      const { data, error } = await client.from('banks').insert(bankToRow(bank)).select().single()
      check(error)
      if (!data) throw new StorageError('unavailable', 'La base no devolvió el banco creado')
      return bankFromRow(data)
    },
    update: async (id, draft) => {
      const bank = validarBanco(draft, id)
      const { data, error } = await client
        .from('banks')
        .update(bankToRow(bank))
        .eq('id', id)
        .select()
        .maybeSingle()
      check(error)
      if (!data) throw new StorageError('not_found', `Banco no encontrado: ${id}`)
      return bankFromRow(data)
    },
    remove: async (id) => {
      const { data, error } = await client.from('banks').delete().eq('id', id).select('id')
      check(error, { '23001': bankInUse, '23503': bankInUse })
      if (!data || data.length === 0)
        throw new StorageError('not_found', `Banco no encontrado: ${id}`)
    },
  }

  const cdts: CdtRepository = {
    list: async (filter = {}) => {
      let query = client.from('cdts').select('*')
      if (filter.bankId !== undefined) query = query.eq('bank_id', filter.bankId)
      if (filter.estado !== undefined) query = query.eq('estado', filter.estado)
      const { data, error } = await query
        .order('fecha_apertura', { ascending: false })
        .order('id', { ascending: true })
      check(error)
      return (data ?? []).map(cdtFromRow)
    },
    get: getCdt,
    create: async (draft) => {
      validarBorradorCdt(draft)
      const cdt = crearCdt(draft, generateId())
      const { data, error } = await client.from('cdts').insert(cdtToRow(cdt)).select().single()
      check(error, { '23503': bankMissing })
      return data ? cdtFromRow(data) : cdt
    },
    update: async (id, draft) => {
      const actual = await getCdt(id)
      if (!actual) throw new StorageError('not_found', `CDT no encontrado: ${id}`)
      validarBorradorCdt(draft)
      const cdt: Cdt = {
        ...draft,
        id,
        estado: draft.estado ?? actual.estado,
        ...(actual.renovadoDesde ? { renovadoDesde: actual.renovadoDesde } : {}),
        fechaVencimiento: calcularVencimiento(draft.fechaApertura, draft.plazoDias),
      }
      const { data, error } = await client
        .from('cdts')
        .update(cdtToRow(cdt))
        .eq('id', id)
        .select()
        .maybeSingle()
      check(error, { '23503': bankMissing })
      if (!data) throw new StorageError('not_found', `CDT no encontrado: ${id}`)
      return cdtFromRow(data)
    },
    remove: async (id) => {
      const { data, error } = await client.from('cdts').delete().eq('id', id).select('id')
      check(error)
      if (!data || data.length === 0)
        throw new StorageError('not_found', `CDT no encontrado: ${id}`)
    },
    renew: async (id, opciones) => {
      const actual = await getCdt(id)
      if (!actual) throw new StorageError('not_found', `CDT no encontrado: ${id}`)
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
      const { error } = await client.rpc('renew_cdt', {
        p_old_id: id,
        p_new: { ...cdtToRow(resultado.nuevo) },
      })
      check(error, {
        '22023': new StorageError('invalid_data', 'Solo se renueva un CDT activo o vencido', {
          details: ['renovacion_estado_invalido'],
        }),
      })
      return resultado
    },
  }

  const settings: SettingsRepository = {
    get: async () => {
      const { data, error } = await client.from('user_settings').select('*').maybeSingle()
      check(error)
      return data ? settingsFromRow(data) : { ...SETTINGS_POR_DEFECTO }
    },
    save: async (value) => {
      const parsed = settingsSchema.safeParse(value)
      if (!parsed.success) {
        throw new StorageError('invalid_data', 'Ajustes inválidos', {
          details: zodDetails(parsed.error),
        })
      }
      const { data, error } = await client
        .from('user_settings')
        .upsert({ user_id: await userId(), ...settingsToRow(parsed.data) })
        .select()
        .single()
      check(error)
      return data ? settingsFromRow(data) : parsed.data
    },
  }

  const data: DataRepository = {
    exportAll: async () => {
      const [b, c, s] = await Promise.all([banks.list(), cdts.list(), settings.get()])
      return {
        app: BACKUP_APP_ID,
        version: BACKUP_VERSION,
        exportadoEn: now().toISOString(),
        banks: b,
        cdts: c,
        settings: s,
      }
    },
    importAll: async (backup) => {
      const parsed = backupSchema.safeParse(backup)
      if (!parsed.success) {
        throw new StorageError('invalid_data', 'El archivo no es un respaldo válido', {
          details: zodDetails(parsed.error),
        })
      }
      const { banks: b, cdts: c, settings: s } = parsed.data
      const { error } = await client.rpc('replace_user_data', {
        p_data: {
          banks: b.map(bankToRow),
          cdts: c.map(cdtToRow),
          settings: settingsToRow(s),
        },
      })
      check(error)
      return { banks: b.length, cdts: c.length }
    },
    merge: async (incoming) => {
      const parsed = z
        .object({ banks: z.array(bankSchema), cdts: z.array(cdtSchema) })
        .safeParse(incoming)
      if (!parsed.success) {
        throw new StorageError('invalid_data', 'Los datos a combinar no son válidos', {
          details: zodDetails(parsed.error),
        })
      }
      const { error } = await client.rpc('upsert_user_data', {
        p_data: {
          banks: parsed.data.banks.map(bankToRow),
          cdts: parsed.data.cdts.map(cdtToRow),
        },
      })
      check(error, { '23503': bankMissing })
      return { banks: parsed.data.banks.length, cdts: parsed.data.cdts.length }
    },
    clear: async () => {
      const { error } = await client.rpc('clear_user_data')
      check(error)
    },
  }

  return { provider: 'supabase', banks, cdts, settings, data }
}
