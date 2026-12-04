import { z } from 'zod'
import {
  esIsoDateValida,
  PLAZO_MAXIMO_DIAS,
  type Bank,
  type CdtDraft,
  type EstadoCdt,
  type Periodicidad,
} from '@/domain/finance'
import { validarCdt, type CdtCampo, type CdtCodigoError } from '@/domain/investments'
import { t } from '@/shared/i18n'
import { parseEntero, parsePesos, parsePorcentaje, porcentajeInput } from '@/shared/lib/parse'
import { formatPesosInput } from '@/shared/lib/parse'
import { estadoCdtSchema, periodicidadSchema } from '@/shared/schemas'

/** Valores del formulario tal como los escribe el usuario (texto). */
export interface CdtFormValues {
  bankId: string
  monto: string
  tasa: string
  plazoDias: string
  fechaApertura: string
  periodicidadPago: Periodicidad
  baseDias: '360' | '365'
  renovacionAutomatica: boolean
  notas: string
  estado: EstadoCdt
}

const tasaValida = (text: string) => {
  const rate = parsePorcentaje(text)
  return rate !== null && rate > 0 && rate <= 1
}

const plazoValido = (text: string) => {
  const n = parseEntero(text)
  return n !== null && n >= 1 && n <= PLAZO_MAXIMO_DIAS
}

/** Campo del dominio → campo del formulario. */
const campoFormulario: Partial<Record<CdtCampo, keyof CdtFormValues>> = {
  montoInvertido: 'monto',
  tasaEA: 'tasa',
}

const mensajeDominio: Record<CdtCodigoError, string> = {
  requerido: t.validation.required,
  monto_invalido: t.validation.amount,
  tasa_fuera_de_rango: t.validation.rate,
  plazo_invalido: t.validation.term,
  fecha_invalida: t.validation.date,
  periodicidad_invalida: t.validation.required,
  periodicidad_mayor_que_plazo: t.validation.periodicityTooLong,
  base_invalida: t.validation.required,
  estado_invalido: t.validation.required,
}

/** Convierte valores ya validados en el borrador del dominio. */
export function formValuesToDraft(v: CdtFormValues): CdtDraft {
  const notas = v.notas.trim()
  return {
    bankId: v.bankId,
    montoInvertido: parsePesos(v.monto) ?? 0,
    tasaEA: parsePorcentaje(v.tasa) ?? 0,
    plazoDias: parseEntero(v.plazoDias) ?? 0,
    fechaApertura: v.fechaApertura,
    periodicidadPago: v.periodicidadPago,
    baseDias: v.baseDias === '365' ? 365 : 360,
    renovacionAutomatica: v.renovacionAutomatica,
    estado: v.estado,
    ...(notas === '' ? {} : { notas }),
  }
}

/** Borrador del dominio → valores editables del formulario. */
export function draftToFormValues(draft: CdtDraft): CdtFormValues {
  return {
    bankId: draft.bankId,
    monto: formatPesosInput(String(draft.montoInvertido)),
    tasa: porcentajeInput(draft.tasaEA),
    plazoDias: String(draft.plazoDias),
    fechaApertura: draft.fechaApertura,
    periodicidadPago: draft.periodicidadPago,
    baseDias: draft.baseDias === 365 ? '365' : '360',
    renovacionAutomatica: draft.renovacionAutomatica,
    notas: draft.notas ?? '',
    estado: draft.estado ?? 'activo',
  }
}

/**
 * Esquema del formulario de CDT: valida el texto, lo convierte a `CdtDraft` y
 * aplica las reglas de negocio del dominio (`validarCdt`) mostrando cada error
 * en su campo.
 */
export const cdtFormSchema = z
  .object({
    bankId: z.string().min(1, t.validation.required),
    monto: z.string().refine((v) => (parsePesos(v) ?? 0) > 0, t.validation.amount),
    tasa: z.string().refine(tasaValida, t.validation.rate),
    plazoDias: z.string().refine(plazoValido, t.validation.term),
    fechaApertura: z.string().refine(esIsoDateValida, t.validation.date),
    periodicidadPago: periodicidadSchema,
    baseDias: z.enum(['360', '365']),
    renovacionAutomatica: z.boolean(),
    notas: z.string().max(500, t.validation.notes),
    estado: estadoCdtSchema,
  })
  .transform(formValuesToDraft)
  .superRefine((draft, ctx) => {
    for (const issue of validarCdt(draft)) {
      ctx.addIssue({
        code: 'custom',
        path: [campoFormulario[issue.campo] ?? issue.campo],
        message: mensajeDominio[issue.codigo],
      })
    }
  })

/** Valores del formulario de renovación. */
export interface RenewFormValues {
  tasa: string
  plazoDias: string
  aporte: string
  reinvertir: boolean
  fechaApertura: string
}

export interface RenewFormOutput {
  tasaEA: number
  plazoDias: number
  aporteAdicional: number
  reinvertirIntereses: boolean
  fechaApertura: string
}

export const renewFormSchema = z
  .object({
    tasa: z.string().refine(tasaValida, t.validation.rate),
    plazoDias: z.string().refine(plazoValido, t.validation.term),
    aporte: z
      .string()
      .refine((v) => v === '' || parsePesos(v) !== null, t.validation.amountNonNegative),
    reinvertir: z.boolean(),
    fechaApertura: z.string().refine(esIsoDateValida, t.validation.date),
  })
  .transform((v): RenewFormOutput => ({
    tasaEA: parsePorcentaje(v.tasa) ?? 0,
    plazoDias: parseEntero(v.plazoDias) ?? 0,
    aporteAdicional: v.aporte === '' ? 0 : (parsePesos(v.aporte) ?? 0),
    reinvertirIntereses: v.reinvertir,
    fechaApertura: v.fechaApertura,
  }))

/** Valores por defecto de un CDT nuevo. */
export function emptyCdtFormValues(hoy: string, bank?: Bank): CdtFormValues {
  return {
    bankId: bank?.id ?? '',
    monto: '',
    tasa: bank ? porcentajeInput(bank.tasaEA) : '',
    plazoDias: '',
    fechaApertura: hoy,
    periodicidadPago: 'al_vencimiento',
    baseDias: '360',
    renovacionAutomatica: false,
    notas: '',
    estado: 'activo',
  }
}

/**
 * Prellenado desde la URL (p. ej. desde el simulador):
 * /cdts/nuevo?banco=&monto=&plazo=&periodicidad=&base=
 * Solo se aplican valores válidos; el resto se ignora.
 */
export function applyPrefill(values: CdtFormValues, params: URLSearchParams): CdtFormValues {
  const monto = parsePesos(params.get('monto') ?? '')
  const plazo = parseEntero(params.get('plazo') ?? '')
  const periodicidad = periodicidadSchema.safeParse(params.get('periodicidad'))
  const base = params.get('base')
  return {
    ...values,
    ...(monto !== null && monto > 0 ? { monto: formatPesosInput(String(monto)) } : {}),
    ...(plazo !== null && plazo >= 1 && plazo <= PLAZO_MAXIMO_DIAS
      ? { plazoDias: String(plazo) }
      : {}),
    ...(periodicidad.success ? { periodicidadPago: periodicidad.data } : {}),
    ...(base === '360' || base === '365' ? { baseDias: base } : {}),
  }
}
