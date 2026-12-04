import { describe, expect, it } from 'vitest'
import css from '../index.css?raw'

/**
 * Contraste WCAG 2.x de los tokens de color (src/index.css) en ambos temas.
 * Texto normal: ≥ 4,5:1 (AA). Componentes de interfaz y gráficos (bordes de
 * campos, interruptores, foco, barras): ≥ 3:1 (criterio 1.4.11).
 */

function tokens(selector: ':root' | '.dark'): Record<string, string> {
  const block = new RegExp(`${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ''
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1] ?? '', m[2] ?? '']),
  )
}

function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((c) => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** Color resultante de `fg` con opacidad `alpha` sobre `bg` (fondos tintados como bg-warn/10). */
function blend(fg: string, alpha: number, bg: string): string {
  const f = rgb(fg)
  const b = rgb(bg)
  const mix = f.map((c, i) => Math.round(c * alpha + (b[i] ?? 0) * (1 - alpha)))
  return `#${mix.map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

const WHITE = '#ffffff'
const SLATE_950 = '#020617'

describe.each([
  ['claro', tokens(':root')],
  ['oscuro', tokens('.dark')],
] as const)('contraste AA, tema %s', (_tema, c) => {
  const t = (name: string) => {
    const value = c[name]
    if (!value) throw new Error(`Token sin definir: --${name}`)
    return value
  }
  const fondos = ['surface', 'surface-muted', 'canvas'] as const

  it.each(['fg', 'fg-muted', 'brand', 'gain', 'warn', 'risk'])(
    'texto --%s ≥ 4,5:1 sobre todas las superficies',
    (texto) => {
      for (const fondo of fondos) expect(contrast(t(texto), t(fondo))).toBeGreaterThanOrEqual(4.5)
    },
  )

  it('texto de botones: primario y peligro ≥ 4,5:1', () => {
    expect(contrast(t('brand-fg'), t('brand'))).toBeGreaterThanOrEqual(4.5)
    const dangerText = _tema === 'claro' ? WHITE : SLATE_950
    expect(contrast(dangerText, t('risk'))).toBeGreaterThanOrEqual(4.5)
  })

  it('notificaciones (texto --canvas sobre --fg) ≥ 4,5:1', () => {
    expect(contrast(t('canvas'), t('fg'))).toBeGreaterThanOrEqual(4.5)
  })

  it.each(['gain', 'warn', 'risk', 'brand'])(
    'etiqueta --%s sobre su fondo tintado al 10 % ≥ 4,5:1',
    (tono) => {
      expect(contrast(t(tono), blend(t(tono), 0.1, t('surface')))).toBeGreaterThanOrEqual(4.5)
    },
  )

  it('bordes de campos, interruptores y foco ≥ 3:1 (1.4.11)', () => {
    for (const fondo of fondos) {
      expect(contrast(t('border-strong'), t(fondo))).toBeGreaterThanOrEqual(3)
      expect(contrast(t('brand'), t(fondo))).toBeGreaterThanOrEqual(3)
    }
  })
})
