import type {
  Bank,
  Cdt,
  CdtDraft,
  OpcionesRenovacion,
  ResultadoRenovacion,
  Settings,
} from '@/domain/finance'
import type { Backup, DataSnapshot } from '@/shared/schemas'
import type { DbProvider } from '@/shared/config'

/**
 * Contratos de persistencia. La UI y los stores solo conocen estas interfaces;
 * local, Supabase y Neon las implementan igual. Todas las operaciones son
 * asíncronas (aunque localStorage no lo sea) para que los proveedores remotos
 * sean intercambiables. Los errores se lanzan como `StorageError`.
 */

export type BankDraft = Omit<Bank, 'id'>

export interface BankRepository {
  list(): Promise<Bank[]>
  get(id: string): Promise<Bank | null>
  create(draft: BankDraft): Promise<Bank>
  update(id: string, draft: BankDraft): Promise<Bank>
  /** Lanza 'conflict' si el banco tiene CDT asociados. */
  remove(id: string): Promise<void>
}

export interface CdtListFilter {
  bankId?: string
  estado?: Cdt['estado']
}

export interface CdtRepository {
  /** Ordenados por fecha de apertura descendente. */
  list(filter?: CdtListFilter): Promise<Cdt[]>
  get(id: string): Promise<Cdt | null>
  /** Deriva id, vencimiento y estado. Lanza 'invalid_data' si el banco no existe. */
  create(draft: CdtDraft): Promise<Cdt>
  /** Recalcula el vencimiento. No cambia id ni la cadena de renovación. */
  update(id: string, draft: CdtDraft): Promise<Cdt>
  remove(id: string): Promise<void>
  /** Marca el anterior como 'renovado' y crea el nuevo en una sola operación. */
  renew(id: string, opciones: Omit<OpcionesRenovacion, 'nuevoId'>): Promise<ResultadoRenovacion>
}

export interface SettingsRepository {
  /** Devuelve los valores por defecto si nunca se guardaron. */
  get(): Promise<Settings>
  save(settings: Settings): Promise<Settings>
}

export interface ImportResult {
  banks: number
  cdts: number
}

export interface DataRepository {
  exportAll(): Promise<Backup>
  /** Reemplaza TODOS los datos por los del respaldo (validado). */
  importAll(backup: unknown): Promise<ImportResult>
  /** Agrega o reemplaza por id, sin borrar lo demás (p. ej. datos de ejemplo). */
  merge(data: Pick<DataSnapshot, 'banks' | 'cdts'>): Promise<ImportResult>
  /** Borra todos los datos del usuario. */
  clear(): Promise<void>
}

/** Conjunto de repositorios de un proveedor. */
export interface AppStorage {
  readonly provider: DbProvider
  readonly banks: BankRepository
  readonly cdts: CdtRepository
  readonly settings: SettingsRepository
  readonly data: DataRepository
}
