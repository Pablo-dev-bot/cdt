import { createContext, use } from 'react'
import type { PortfolioData } from '../lib/portfolioData'

export const PortfolioContext = createContext<PortfolioData | null>(null)

/**
 * Datos del portafolio para los widgets del dashboard. Cualquier feature puede
 * registrar un widget que los use (importando desde "@/features/dashboard").
 */
export function usePortfolio(): PortfolioData {
  const data = use(PortfolioContext)
  if (!data) throw new Error('usePortfolio debe usarse dentro de un widget del dashboard')
  return data
}
