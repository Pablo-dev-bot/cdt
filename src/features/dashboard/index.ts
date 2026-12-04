import { RiDashboardLine } from '@remixicon/react'
import { lazy, type ComponentType } from 'react'
import { t } from '@/shared/i18n'
import type { AppModule, DashboardWidget } from '@/shared/modules'

type WidgetModule = Record<string, ComponentType>

/** Carga diferida de un widget: las gráficas (Recharts) no pesan en el arranque. */
function lazyWidget(load: () => Promise<WidgetModule>, name: string): ComponentType {
  return lazy(async () => {
    const component = (await load())[name]
    if (!component) throw new Error(`Widget no encontrado: ${name}`)
    return { default: component }
  })
}

const kpis = () => import('./components/widgets/KpiWidgets')

/**
 * Widgets propios del dashboard. Otra feature puede aportar los suyos en su
 * AppModule (usando `usePortfolio()`); el dashboard los ordena por `order`.
 */
const widgets: DashboardWidget[] = [
  {
    id: 'alerts',
    order: 5,
    size: 'full',
    Component: lazyWidget(() => import('./components/widgets/AlertsWidget'), 'AlertsWidget'),
  },
  { id: 'hero', order: 10, size: 'full', Component: lazyWidget(kpis, 'HeroWidget') },
  { id: 'accrued', order: 20, size: 'sm', Component: lazyWidget(kpis, 'AccruedWidget') },
  { id: 'projected', order: 30, size: 'sm', Component: lazyWidget(kpis, 'ProjectedWidget') },
  { id: 'withholding', order: 40, size: 'sm', Component: lazyWidget(kpis, 'WithholdingWidget') },
  { id: 'rate', order: 50, size: 'sm', Component: lazyWidget(kpis, 'RateWidget') },
  {
    id: 'next-maturity',
    order: 60,
    size: 'md',
    Component: lazyWidget(kpis, 'NextMaturityWidget'),
  },
  { id: 'goal', order: 70, size: 'md', Component: lazyWidget(kpis, 'GoalWidget') },
  {
    id: 'chart-bank-share',
    order: 100,
    size: 'md',
    Component: lazyWidget(() => import('./components/charts/BankShareChart'), 'BankShareChart'),
  },
  {
    id: 'chart-rates',
    order: 110,
    size: 'md',
    Component: lazyWidget(() => import('./components/charts/RatesByBankChart'), 'RatesByBankChart'),
  },
  {
    id: 'chart-maturities',
    order: 120,
    size: 'full',
    Component: lazyWidget(() => import('./components/charts/MaturitiesChart'), 'MaturitiesChart'),
  },
  {
    id: 'chart-growth',
    order: 130,
    size: 'full',
    Component: lazyWidget(() => import('./components/charts/GrowthChart'), 'GrowthChart'),
  },
]

export const dashboardModule: AppModule = {
  id: 'dashboard',
  enabled: true,
  routes: [
    {
      index: true,
      lazy: async () => ({ Component: (await import('./components/DashboardPage')).DashboardPage }),
    },
  ],
  navItems: [
    {
      id: 'dashboard',
      to: '/',
      label: t.nav.dashboard,
      icon: RiDashboardLine,
      order: 10,
      mobile: true,
    },
  ],
  widgets,
}

export { usePortfolio } from './hooks/portfolioContext'
export type { PortfolioData, AlertaVista, Institucion } from './lib/portfolioData'
export { usePortfolioData, type PortfolioState } from './hooks/usePortfolioData'
