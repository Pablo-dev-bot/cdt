/** Marcas del eje X: cada año; cada 5 años si el horizonte supera 10 años. */
export function yearTicks(meses: number): number[] {
  const anios = Math.floor(meses / 12)
  const paso = anios > 10 ? 5 : 1
  const ticks = [0]
  for (let a = paso; a <= anios; a += paso) ticks.push(a * 12)
  return ticks
}

/**
 * Redondea hacia arriba a un número "limpio" (1; 1,2; 1,5; 2; 2,5; 3; 4; 5; 6; 8 × 10ⁿ)
 * para el tope del eje Y, así la última marca no queda en un valor como $105,7 M.
 * @example niceCeil(105_699_759) // 120_000_000
 * @example niceCeil(18_611_691)  // 20_000_000
 */
export function niceCeil(value: number): number {
  if (value <= 0) return 0
  const exponent = 10 ** Math.floor(Math.log10(value))
  const fraction = value / exponent
  const steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
  const step = steps.find((s) => fraction <= s) ?? 10
  return step * exponent
}
