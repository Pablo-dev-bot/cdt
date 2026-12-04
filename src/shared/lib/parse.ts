/**
 * Conversión de lo que escribe el usuario (es-CO) a valores del dominio.
 * Devuelven `null` si el texto no es válido; nunca lanzan.
 */

const pesosGrouping = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 0,
  useGrouping: 'always',
})

/**
 * Pesos enteros desde texto con o sin separadores de miles.
 * @example parsePesos('1.250.000') // 1250000
 * @example parsePesos('$ 1250000') // 1250000
 * @example parsePesos('12,5')      // null (los pesos no llevan decimales)
 */
export function parsePesos(text: string): number | null {
  const clean = text.replace(/[$\s.]/g, '')
  if (!/^\d+$/.test(clean)) return null
  const value = Number(clean)
  return Number.isSafeInteger(value) ? value : null
}

/**
 * Formatea mientras se escribe: deja solo dígitos y agrega puntos de miles.
 * @example formatPesosInput('1250000') // '1.250.000'
 * @example formatPesosInput('12a3')    // '123'
 */
export function formatPesosInput(text: string): string {
  const digits = text
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, 15)
  return digits === '' ? '' : pesosGrouping.format(Number(digits))
}

/**
 * Porcentaje escrito por el usuario → fracción. Acepta coma o punto decimal.
 * @example parsePorcentaje('10,5') // 0.105
 * @example parsePorcentaje('12.25') // 0.1225
 * @example parsePorcentaje('-1,2') // -0.012
 */
export function parsePorcentaje(text: string): number | null {
  const clean = text.trim().replace('%', '').trim().replace(',', '.')
  if (!/^-?\d+(\.\d+)?$/.test(clean)) return null
  // Redondeo a 6 decimales de fracción (4 de porcentaje) para evitar 0.10500000000000001.
  return Math.round(Number(clean) * 1e4) / 1e6
}

/**
 * Fracción → texto editable en porcentaje con coma decimal, sin ceros sobrantes.
 * @example porcentajeInput(0.105) // '10,5'
 * @example porcentajeInput(0.1)   // '10'
 */
export function porcentajeInput(rate: number): string {
  return String(Math.round(rate * 1e6) / 1e4).replace('.', ',')
}

/**
 * Entero positivo desde texto.
 * @example parseEntero('180') // 180
 * @example parseEntero('18.5') // null
 */
export function parseEntero(text: string): number | null {
  const clean = text.trim()
  if (!/^\d+$/.test(clean)) return null
  const value = Number(clean)
  return Number.isSafeInteger(value) ? value : null
}

/**
 * Lista de enteros separados por coma o espacio, sin duplicados y ordenada.
 * @example parseListaEnteros('180, 90 360') // [90, 180, 360]
 * @example parseListaEnteros('')            // []
 */
export function parseListaEnteros(text: string): number[] | null {
  const parts = text.split(/[\s,;]+/).filter(Boolean)
  const values: number[] = []
  for (const part of parts) {
    const value = parseEntero(part)
    if (value === null) return null
    values.push(value)
  }
  return [...new Set(values)].sort((a, b) => a - b)
}
