import { CHART_THEME, type ChartTheme } from '@/shared/ui/chartTheme'
import { useTheme } from './useTheme'

/** Colores de gráficos del tema activo (los SVG necesitan valores, no variables CSS). */
export function useChartTheme(): ChartTheme {
  return CHART_THEME[useTheme().resolved]
}
