import { z } from 'zod'
import { esIsoDateValida, PLAZO_MAXIMO_DIAS, type Bank } from '@/domain/finance'
import type { BankDraft } from '@/infrastructure/storage'
import { BANK_SWATCHES } from '@/shared/ui/chartTheme'
import { t } from '@/shared/i18n'
import {
  formatPesosInput,
  parseListaEnteros,
  parsePesos,
  parsePorcentaje,
  porcentajeInput,
} from '@/shared/lib/parse'

/** Valores del formulario de banco tal como se escriben. */
export interface BankFormValues {
  nombre: string
  color: string
  tasa: string
  fechaActualizacionTasa: string
  montoMinimo: string
  plazos: string
}

const plazosValidos = (text: string) => {
  const list = parseListaEnteros(text)
  return list !== null && list.every((p) => p >= 1 && p <= PLAZO_MAXIMO_DIAS) && list.length <= 50
}

export const bankFormSchema = z
  .object({
    nombre: z.string().trim().min(1, t.validation.name).max(80, t.validation.name),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/, t.validation.color),
    tasa: z.string().refine((v) => {
      const r = parsePorcentaje(v)
      return r !== null && r > 0 && r <= 1
    }, t.validation.rate),
    fechaActualizacionTasa: z.string().refine(esIsoDateValida, t.validation.date),
    montoMinimo: z
      .string()
      .refine((v) => v.trim() === '' || parsePesos(v) !== null, t.validation.amountNonNegative),
    plazos: z.string().refine(plazosValidos, t.validation.terms),
  })
  .transform((v): BankDraft => ({
    nombre: v.nombre.trim(),
    color: v.color.toLowerCase(),
    tasaEA: parsePorcentaje(v.tasa) ?? 0,
    fechaActualizacionTasa: v.fechaActualizacionTasa,
    montoMinimo: v.montoMinimo.trim() === '' ? 0 : (parsePesos(v.montoMinimo) ?? 0),
    plazosDisponibles: parseListaEnteros(v.plazos) ?? [],
  }))

export function bankToFormValues(bank: Bank | BankDraft): BankFormValues {
  return {
    nombre: bank.nombre,
    color: bank.color,
    tasa: porcentajeInput(bank.tasaEA),
    fechaActualizacionTasa: bank.fechaActualizacionTasa,
    montoMinimo: bank.montoMinimo === 0 ? '' : formatPesosInput(String(bank.montoMinimo)),
    plazos: bank.plazosDisponibles.join(', '),
  }
}

export function emptyBankFormValues(hoy: string): BankFormValues {
  return {
    nombre: '',
    color: BANK_SWATCHES[0].hex,
    tasa: '',
    fechaActualizacionTasa: hoy,
    montoMinimo: '',
    plazos: '90, 180, 360',
  }
}
