import type { RouteObject } from 'react-router'
import type { PortfolioSource } from '@/shared/investments'
import type { AppModule, DashboardWidget, NavItem } from './types'

/** Resultado de combinar todos los módulos habilitados. */
export interface ModuleRegistry {
  routes: RouteObject[]
  navItems: NavItem[]
  widgets: DashboardWidget[]
  portfolioSources: PortfolioSource[]
}

/**
 * Combina los módulos habilitados en un único registro ordenado.
 * Lanza error si dos módulos declaran el mismo id (evita colisiones silenciosas).
 */
export function buildRegistry(modules: readonly AppModule[]): ModuleRegistry {
  const enabled = modules.filter((m) => m.enabled)
  assertUniqueIds(
    'módulo',
    enabled.map((m) => m.id),
  )

  const navItems = enabled.flatMap((m) => m.navItems).sort((a, b) => a.order - b.order)
  const widgets = enabled.flatMap((m) => m.widgets).sort((a, b) => a.order - b.order)
  assertUniqueIds(
    'ítem de menú',
    navItems.map((n) => n.id),
  )
  assertUniqueIds(
    'widget',
    widgets.map((w) => w.id),
  )

  const portfolioSources = enabled.flatMap((m) => m.portfolioSources ?? [])
  assertUniqueIds(
    'fuente de portafolio',
    portfolioSources.map((s) => s.id),
  )

  return {
    routes: enabled.flatMap((m) => m.routes),
    navItems,
    widgets,
    portfolioSources,
  }
}

function assertUniqueIds(kind: string, ids: readonly string[]): void {
  const seen = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) throw new Error(`Id de ${kind} duplicado en el registro: "${id}"`)
    seen.add(id)
  }
}
