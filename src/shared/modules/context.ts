import { createContext, use } from 'react'
import type { ModuleRegistry } from './registry'

/**
 * Registro de módulos disponible para toda la app. Así el dashboard (una feature)
 * lee los widgets sin importar src/app, evitando dependencias circulares.
 */
export const RegistryContext = createContext<ModuleRegistry | null>(null)

export function useModuleRegistry(): ModuleRegistry {
  const registry = use(RegistryContext)
  if (!registry) throw new Error('useModuleRegistry debe usarse dentro de ModuleRegistryProvider')
  return registry
}

export function useNavItems() {
  return useModuleRegistry().navItems
}

export function useDashboardWidgets() {
  return useModuleRegistry().widgets
}

export function usePortfolioSources() {
  return useModuleRegistry().portfolioSources
}
