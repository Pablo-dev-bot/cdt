export type { AppModule, DashboardWidget, NavItem, WidgetSize } from './types'
export { buildRegistry, type ModuleRegistry } from './registry'
export { useModuleRegistry, useNavItems, useDashboardWidgets, usePortfolioSources } from './context'
export { ModuleRegistryProvider } from './ModuleRegistryProvider'
