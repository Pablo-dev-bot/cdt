import type { RemixiconComponentType } from '@remixicon/react'
import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router'
import type { PortfolioSource } from '@/shared/investments'

/** Ítem del menú principal aportado por una feature. */
export interface NavItem {
  id: string
  /** Ruta absoluta, p. ej. "/cdts". */
  to: string
  label: string
  icon: RemixiconComponentType
  /** Orden ascendente en el menú. */
  order: number
  /** Si se muestra en la barra inferior del celular (máx. 5 ítems). */
  mobile: boolean
}

/** Ancho que ocupa un widget en la grilla del dashboard. */
export type WidgetSize = 'sm' | 'md' | 'lg' | 'full'

/**
 * Widget del dashboard. El dashboard no conoce a nadie: solo renderiza los
 * widgets registrados, en orden. Un nuevo tipo de inversión agrega los suyos.
 */
export interface DashboardWidget {
  id: string
  order: number
  size: WidgetSize
  Component: ComponentType
}

/**
 * Contrato de una feature con la aplicación. Cada feature lo exporta desde
 * su index.ts y se registra en src/app/modules.ts.
 */
export interface AppModule {
  id: string
  /** Si es false (p. ej. por feature flag) el módulo no se registra. */
  enabled: boolean
  /** Rutas hijas del layout principal (paths relativos, sin "/" inicial). */
  routes: RouteObject[]
  navItems: NavItem[]
  widgets: DashboardWidget[]
  /** Fuentes de posiciones para el portafolio (solo tipos de inversión). */
  portfolioSources?: PortfolioSource[]
}
