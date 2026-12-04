import type { Bank, ResumenPortafolio, Settings } from '@/domain/finance'
import { formatPesosInput, porcentajeInput } from '@/shared/lib/parse'
import type { CompareInput } from '../hooks/useBankComparison'
import type { PlanInput } from '../hooks/useSavingsPlan'

/** Monto sugerido si el usuario aún no define un aporte mensual. */
const MONTO_SUGERIDO = 1_000_000
const PLAZO_SUGERIDO = 180

/**
 * Valores iniciales del simulador a partir de tus datos:
 * - Comparar: tu aporte mensual (o $1.000.000) y el plazo más común del catálogo.
 * - Plan: valor actual del portafolio, tu aporte, tu tasa promedio (o la mejor
 *   del catálogo) e inflación de Ajustes, a 5 años.
 */
export function simulatorDefaults({
  resumen,
  settings,
  banks,
}: {
  resumen: ResumenPortafolio
  settings: Settings
  banks: readonly Bank[]
}): { compare: CompareInput; plan: PlanInput } {
  const conteo = new Map<number, number>()
  for (const b of banks)
    for (const p of b.plazosDisponibles) conteo.set(p, (conteo.get(p) ?? 0) + 1)
  const plazoComun =
    [...conteo.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? PLAZO_SUGERIDO
  const mejorTasa = banks.reduce((max, b) => Math.max(max, b.tasaEA), 0)
  const tasa = resumen.tasaPromedioPonderada ?? (mejorTasa > 0 ? mejorTasa : null)
  const aporte = settings.aporteMensual

  return {
    compare: {
      monto: formatPesosInput(String(aporte > 0 ? aporte : MONTO_SUGERIDO)),
      plazoDias: String(plazoComun),
      periodicidadPago: 'al_vencimiento',
      baseDias: '360',
    },
    plan: {
      capitalInicial: resumen.valorActual > 0 ? formatPesosInput(String(resumen.valorActual)) : '',
      aporteMensual: aporte > 0 ? formatPesosInput(String(aporte)) : '',
      // Dos decimales de porcentaje: 10,1628 % → 10,16 %.
      tasa: tasa === null ? '' : porcentajeInput(Math.round(tasa * 10_000) / 10_000),
      anios: '5',
      inflacion: porcentajeInput(settings.inflacionAnual),
    },
  }
}
