import { format as formatDate } from 'date-fns'
import { es } from 'date-fns/locale'
import { parseIsoDate, type IsoDate, type Pesos, type Rate } from '@/domain/finance'
import { t } from '@/shared/i18n'

/**
 * Formato de presentación es-CO. Único lugar donde se redondea para mostrar.
 * Ejemplos: $1.250.000 · 12,50% E.A. · 4 dic 2026
 */

const pesosFormatter = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 0,
  useGrouping: 'always',
})

const percentFormatters = new Map<number, Intl.NumberFormat>()
function percentFormatter(decimals: number): Intl.NumberFormat {
  let formatter = percentFormatters.get(decimals)
  if (!formatter) {
    formatter = new Intl.NumberFormat('es-CO', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: 'always',
    })
    percentFormatters.set(decimals, formatter)
  }
  return formatter
}

/**
 * @example formatPesos(1_250_000) // '$1.250.000'
 * @example formatPesos(-5000)     // '-$5.000'
 */
export function formatPesos(value: Pesos): string {
  const formatted = `$${pesosFormatter.format(Math.abs(value))}`
  return value < 0 ? `-${formatted}` : formatted
}

/**
 * Formatea una tasa expresada como fracción (0.125 = 12,5 %).
 * @example formatPorcentaje(0.125)                         // '12,50%'
 * @example formatPorcentaje(0.125, { sufijo: 'E.A.' })     // '12,50% E.A.'
 * @example formatPorcentaje(-0.0095, { decimales: 1 })      // '-1,0%'
 */
export function formatPorcentaje(
  rate: Rate,
  { decimales = 2, sufijo }: { decimales?: number; sufijo?: string } = {},
): string {
  const text = `${percentFormatter(decimales).format(rate * 100)}%`
  return sufijo ? `${text} ${sufijo}` : text
}

/** @example formatTasaEA(0.125) // '12,50% E.A.' */
export function formatTasaEA(rate: Rate): string {
  return formatPorcentaje(rate, { sufijo: t.units.ea })
}

/** @example formatTasaNmv(0.0956896851) // '9,57% NMV' */
export function formatTasaNmv(rate: Rate): string {
  return formatPorcentaje(rate, { sufijo: t.units.nmv })
}

/** @example formatFecha('2026-12-04') // '4 dic 2026' */
export function formatFecha(date: IsoDate): string {
  return formatDate(parseIsoDate(date), 'd MMM yyyy', { locale: es })
}

/** @example formatMes('2026-12') // 'dic 2026' */
export function formatMes(month: string): string {
  return formatDate(parseIsoDate(`${month}-01`), 'MMM yyyy', { locale: es })
}

const compactFormatter = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 1,
  useGrouping: 'always',
})

/**
 * Pesos abreviados para ejes y espacios reducidos.
 * @example formatPesosCompacto(950_000)       // '$950 mil'
 * @example formatPesosCompacto(12_500_000)    // '$12,5 M'
 * @example formatPesosCompacto(2_300_000_000) // '$2.300 M'
 */
export function formatPesosCompacto(value: Pesos): string {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}$${compactFormatter.format(abs / 1_000_000)} M`
  if (abs >= 1_000) return `${sign}$${compactFormatter.format(abs / 1_000)} mil`
  return `${sign}$${compactFormatter.format(abs)}`
}
