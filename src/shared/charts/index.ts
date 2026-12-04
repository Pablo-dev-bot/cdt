/**
 * Componentes de gráficas compartidos. Van en una entrada aparte de
 * "@/shared/ui" para que Recharts solo se descargue donde se usa (widgets y
 * pantallas diferidas), nunca en el arranque.
 */
export { ChartCard, ChartTooltipBox, type ChartTable } from './ChartCard'
export { ProjectionChart } from './ProjectionChart'
export { niceCeil, yearTicks } from './ticks'
