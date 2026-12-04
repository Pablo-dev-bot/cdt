/**
 * Colores de gráficos, validados con el validador de la skill dataviz
 * (CVD ΔE ≥ 8 entre vecinos, piso de visión normal ≥ 15) sobre las superficies
 * de la app: claro #ffffff y oscuro #0f172a. Ver docs/adr/0004.
 * En modo claro, naranja y aqua quedan bajo 3:1 de contraste con la superficie:
 * por eso cada gráfico lleva leyenda con texto y tabla de datos.
 */
export const CHART_THEME = {
  light: {
    series: ['#257de0', '#f47230', '#00b894'],
    grid: '#e2e8f0',
    axis: '#cbd5e1',
    text: '#0f172a',
    muted: '#475569',
    surface: '#ffffff',
  },
  dark: {
    series: ['#338ced', '#e76624', '#00a888'],
    grid: '#1e293b',
    axis: '#334155',
    text: '#f1f5f9',
    muted: '#94a3b8',
    surface: '#0f172a',
  },
} as const

export type ChartTheme = (typeof CHART_THEME)['light' | 'dark']

/**
 * Colores sugeridos para bancos. Un solo valor sirve en claro y en oscuro: en
 * este orden pasan todos los controles en ambos modos (amarillo y rosa se
 * excluyeron porque fallan la banda de luminosidad sobre el fondo oscuro).
 */
export const BANK_SWATCHES = [
  { hex: '#257de0', name: 'Azul' },
  { hex: '#f47230', name: 'Naranja' },
  { hex: '#00b894', name: 'Aguamarina' },
  { hex: '#008a17', name: 'Verde' },
  { hex: '#6a4ce2', name: 'Violeta' },
  { hex: '#ec4647', name: 'Rojo' },
] as const
