import { z } from 'zod'
import type { Settings } from '@/domain/finance'
import { t } from '@/shared/i18n'
import { formatPesosInput, parsePesos, parsePorcentaje, porcentajeInput } from '@/shared/lib/parse'

export interface SettingsFormValues {
  inflacion: string
  aporte: string
  meta: string
}

const pesosOpcionales = z
  .string()
  .refine((v) => v.trim() === '' || parsePesos(v) !== null, t.validation.amountNonNegative)

export const settingsFormSchema = z
  .object({
    inflacion: z.string().refine((v) => {
      const r = parsePorcentaje(v)
      return r !== null && r >= -0.5 && r <= 5
    }, t.validation.inflation),
    aporte: pesosOpcionales,
    meta: pesosOpcionales,
  })
  .transform((v): Settings => ({
    inflacionAnual: parsePorcentaje(v.inflacion) ?? 0,
    aporteMensual: v.aporte.trim() === '' ? 0 : (parsePesos(v.aporte) ?? 0),
    metaAhorro: v.meta.trim() === '' ? 0 : (parsePesos(v.meta) ?? 0),
  }))

export function settingsToFormValues(s: Settings): SettingsFormValues {
  return {
    inflacion: porcentajeInput(s.inflacionAnual),
    aporte: s.aporteMensual === 0 ? '' : formatPesosInput(String(s.aporteMensual)),
    meta: s.metaAhorro === 0 ? '' : formatPesosInput(String(s.metaAhorro)),
  }
}
