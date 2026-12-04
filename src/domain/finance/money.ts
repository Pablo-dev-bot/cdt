import type { Pesos } from './types'

/**
 * Convierte un valor en pesos con decimales a pesos enteros, redondeando
 * la mitad hacia arriba (lejos de cero). Corrige el error de coma flotante
 * para que 1952.5 no termine como 1952.4999… → 1952.
 *
 * Fórmula: sign(x) × round(|x| × (1 + ε))
 * @example toPesos(48808.848) // 48809
 * @example toPesos(1952.5)    // 1953
 */
export function toPesos(value: number): Pesos {
  if (!Number.isFinite(value)) throw new RangeError(`Monto no finito: ${value}`)
  const rounded = Math.sign(value) * Math.round(Math.abs(value) * (1 + Number.EPSILON))
  return rounded === 0 ? 0 : rounded // evita -0
}

/**
 * Suma montos en pesos enteros.
 * @example sumPesos([1000, 2500]) // 3500
 */
export function sumPesos(values: readonly Pesos[]): Pesos {
  return values.reduce((total, value) => total + value, 0)
}

/** true si el valor es un monto válido en pesos enteros (≥ 0). */
export function esPesosValidos(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0
}
