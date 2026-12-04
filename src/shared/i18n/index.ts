import { esCO, type Messages } from './es-CO'

/** Locale activo. Para traducir: crear `<locale>.ts` que cumpla `Messages`. */
export const locale = 'es-CO'

/** Diccionario de textos de la interfaz. Uso: `t.nav.dashboard`. */
export const t: Messages = esCO

/**
 * Reemplaza marcadores `{nombre}` en un texto.
 * @example fmt('Vence en {dias}', { dias: '5 días' }) // 'Vence en 5 días'
 */
export function fmt(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = vars[key]
    return value === undefined ? match : String(value)
  })
}

/** "1 día" / "5 días". */
export function dias(n: number): string {
  return Math.abs(n) === 1 ? t.common.oneDay : fmt(t.common.days, { n: Math.abs(n) })
}

/**
 * Mensaje para el usuario a partir de cualquier error. Reconoce los errores
 * con `code` (StorageError) por su forma, sin depender de infraestructura.
 */
export function errorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = error.code
    const messages: Readonly<Record<string, string>> = t.storageErrors
    if (typeof code === 'string' && code in messages) return messages[code] ?? ''
  }
  return t.storageErrors.unknown
}

export type { Messages }
