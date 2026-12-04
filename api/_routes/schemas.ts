import { z } from 'zod'
import {
  baseDiasSchema,
  bankSchema,
  cdtSchema,
  estadoCdtSchema,
  isoDateSchema,
  periodicidadSchema,
  pesosSchema,
  rateSchema,
} from '../../src/shared/schemas'

/** Cuerpos de las peticiones de la API v1 (validados con los mismos esquemas del frontend). */
export const bankDraftBody = bankSchema.omit({ id: true })

export const cdtDraftBody = cdtSchema
  .omit({ id: true, fechaVencimiento: true, estado: true })
  .extend({ estado: estadoCdtSchema.optional() })

export const renewBody = z.object({
  tasaEA: rateSchema.optional(),
  plazoDias: z.number().int().positive().max(3650).optional(),
  periodicidadPago: periodicidadSchema.optional(),
  baseDias: baseDiasSchema.optional(),
  aporteAdicional: pesosSchema.optional(),
  fechaApertura: isoDateSchema.optional(),
  reinvertirIntereses: z.boolean().optional(),
})

export const cdtListQuery = z.object({
  bankId: z.string().min(1).optional(),
  estado: estadoCdtSchema.optional(),
})
