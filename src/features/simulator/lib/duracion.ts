import { fmt, t } from '@/shared/i18n'

/**
 * Meses en texto: "8 meses", "1 año", "3 años y 5 meses".
 * @example duracion(41) // '3 años y 5 meses'
 */
export function duracion(totalMeses: number): string {
  const p = t.simulator.plan
  const anios = Math.floor(totalMeses / 12)
  const meses = totalMeses % 12
  const a = anios === 1 ? p.oneYear : fmt(p.years, { n: anios })
  const m = meses === 1 ? p.oneMonth : fmt(p.months, { n: meses })
  if (anios === 0) return m
  if (meses === 0) return a
  return fmt(p.yearsAndMonths, { anios: a, meses: m })
}
