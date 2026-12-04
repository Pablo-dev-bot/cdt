import { RiSafe2Line } from '@remixicon/react'
import { t } from '@/shared/i18n'
import type { AppModule } from '@/shared/modules'
import { cdtPortfolioSource } from './portfolioSource'

const formPage = async () => ({
  Component: (await import('./components/CdtFormPage')).CdtFormPage,
})

export const cdtModule: AppModule = {
  id: 'cdt',
  enabled: true,
  routes: [
    {
      path: 'cdts',
      children: [
        {
          index: true,
          lazy: async () => ({ Component: (await import('./components/CdtListPage')).CdtListPage }),
        },
        { path: 'nuevo', lazy: formPage },
        {
          path: ':id',
          lazy: async () => ({
            Component: (await import('./components/CdtDetailPage')).CdtDetailPage,
          }),
        },
        { path: ':id/editar', lazy: formPage },
        {
          path: ':id/renovar',
          lazy: async () => ({
            Component: (await import('./components/CdtRenewPage')).CdtRenewPage,
          }),
        },
      ],
    },
  ],
  navItems: [
    { id: 'cdts', to: '/cdts', label: t.nav.cdts, icon: RiSafe2Line, order: 20, mobile: true },
  ],
  widgets: [],
  portfolioSources: [cdtPortfolioSource],
}

export {
  cdtStore,
  useCdtStore,
  createCdtStore,
  cdtToDraft,
  type CdtStoreState,
} from './store/cdtStore'
export { useCdts } from './hooks/useCdts'
export { cdtInvestmentModule } from './investmentModule'
export { cdtPortfolioSource } from './portfolioSource'
export type * from './types'
