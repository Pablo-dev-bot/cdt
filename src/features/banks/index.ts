import { RiBankLine } from '@remixicon/react'
import { t } from '@/shared/i18n'
import type { AppModule } from '@/shared/modules'

const formPage = async () => ({
  Component: (await import('./components/BankFormPage')).BankFormPage,
})

export const banksModule: AppModule = {
  id: 'banks',
  enabled: true,
  routes: [
    {
      path: 'bancos',
      children: [
        {
          index: true,
          lazy: async () => ({ Component: (await import('./components/BanksPage')).BanksPage }),
        },
        { path: 'nuevo', lazy: formPage },
        { path: ':id/editar', lazy: formPage },
      ],
    },
  ],
  navItems: [
    { id: 'banks', to: '/bancos', label: t.nav.banks, icon: RiBankLine, order: 30, mobile: true },
  ],
  widgets: [],
}

export {
  banksStore,
  useBanksStore,
  createBanksStore,
  type BanksStoreState,
} from './store/banksStore'
export { useBanks } from './hooks/useBanks'
export type * from './types'
