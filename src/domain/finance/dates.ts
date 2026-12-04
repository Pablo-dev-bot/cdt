import { addDays, differenceInCalendarDays, format, isValid, parse } from 'date-fns'
import type { IsoDate } from './types'

const ISO_FORMAT = 'yyyy-MM-dd'
const ISO_REGEX = /^\d{4}-\d{2}-\d{2}$/

/**
 * Convierte `yyyy-MM-dd` en Date local a medianoche. Lanza si no es válida.
 * Se usa hora local (no UTC) para que "hoy" coincida con el calendario del usuario.
 * @example parseIsoDate('2026-12-04') // Date 4 dic 2026 00:00 local
 */
export function parseIsoDate(value: IsoDate): Date {
  const date = ISO_REGEX.test(value) ? parse(value, ISO_FORMAT, new Date(2000, 0, 1)) : null
  if (!date || !isValid(date))
    throw new RangeError(`Fecha inválida (se espera yyyy-MM-dd): "${value}"`)
  return date
}

/** true si el texto es una fecha de calendario `yyyy-MM-dd` real (rechaza 2026-02-30). */
export function esIsoDateValida(value: string): boolean {
  if (!ISO_REGEX.test(value)) return false
  const date = parse(value, ISO_FORMAT, new Date(2000, 0, 1))
  return isValid(date) && format(date, ISO_FORMAT) === value
}

/** @example toIsoDate(new Date(2026, 11, 4)) // '2026-12-04' */
export function toIsoDate(date: Date): IsoDate {
  return format(date, ISO_FORMAT)
}

/** @example addDaysIso('2026-01-01', 180) // '2026-06-30' */
export function addDaysIso(date: IsoDate, days: number): IsoDate {
  return toIsoDate(addDays(parseIsoDate(date), days))
}

/**
 * Días de calendario de `from` a `to` (negativo si `to` es anterior).
 * Ignora horas y cambios de horario.
 * @example diffDays('2026-01-01', '2026-01-31') // 30
 */
export function diffDays(from: IsoDate, to: IsoDate): number {
  return differenceInCalendarDays(parseIsoDate(to), parseIsoDate(from))
}

/** Fecha de hoy en formato ISO local. */
export function hoyIso(): IsoDate {
  return toIsoDate(new Date())
}
