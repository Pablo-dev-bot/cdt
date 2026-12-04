import { z } from 'zod'
import {
  esIsoDateValida,
  PLAZO_MAXIMO_DIAS,
  type Bank,
  type Cdt,
  type Settings,
} from '../../domain/finance'

/**
 * Esquemas Zod de las entidades persistidas. Validan datos que vienen de
 * fuera del código (localStorage, respaldos JSON, API). Deben coincidir con
 * los tipos de src/domain/finance: `satisfies z.ZodType<T>` lo garantiza.
 * Las reglas de negocio (p. ej. periodicidad ≤ plazo) viven en el dominio.
 */

export const isoDateSchema = z
  .string()
  .refine(esIsoDateValida, { error: 'Fecha inválida (se espera yyyy-MM-dd)' })

/** Pesos enteros no negativos. */
export const pesosSchema = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)

/** Tasa como fracción decimal (0,1 = 10 %), entre 0 y 100 %. */
export const rateSchema = z.number().min(0).max(1)

export const idSchema = z.string().trim().min(1).max(100)

export const periodicidadSchema = z.enum(['mensual', 'trimestral', 'semestral', 'al_vencimiento'])
export const estadoCdtSchema = z.enum(['activo', 'vencido', 'renovado', 'cancelado'])
export const baseDiasSchema = z.union([z.literal(360), z.literal(365)])

export const bankSchema = z.object({
  id: idSchema,
  nombre: z.string().trim().min(1).max(80),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color hex inválido (#rrggbb)'),
  tasaEA: rateSchema,
  fechaActualizacionTasa: isoDateSchema,
  montoMinimo: pesosSchema,
  plazosDisponibles: z.array(z.number().int().positive().max(PLAZO_MAXIMO_DIAS)).max(50),
}) satisfies z.ZodType<Bank>

export const cdtSchema = z.object({
  id: idSchema,
  bankId: idSchema,
  montoInvertido: pesosSchema.positive(),
  tasaEA: rateSchema,
  plazoDias: z.number().int().positive().max(PLAZO_MAXIMO_DIAS),
  fechaApertura: isoDateSchema,
  fechaVencimiento: isoDateSchema,
  periodicidadPago: periodicidadSchema,
  baseDias: baseDiasSchema,
  estado: estadoCdtSchema,
  renovacionAutomatica: z.boolean(),
  renovadoDesde: idSchema.optional(),
  notas: z.string().max(500).optional(),
}) satisfies z.ZodType<Cdt>

export const settingsSchema = z.object({
  inflacionAnual: z.number().min(-0.5).max(5),
  aporteMensual: pesosSchema,
  metaAhorro: pesosSchema,
}) satisfies z.ZodType<Settings>
