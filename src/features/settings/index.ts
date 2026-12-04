import { RiSettings3Line } from '@remixicon/react'
import { t } from '@/shared/i18n'
import type { AppModule } from '@/shared/modules'

export const settingsModule: AppModule = {
  id: 'settings',
  enabled: true,
  routes: [
    {
      path: 'ajustes',
      lazy: async () => ({ Component: (await import('./components/SettingsPage')).SettingsPage }),
    },
  ],
  navItems: [
    {
      id: 'settings',
      to: '/ajustes',
      label: t.nav.settings,
      icon: RiSettings3Line,
      order: 90,
      mobile: true,
    },
  ],
  widgets: [],
}

export {
  settingsStore,
  useSettingsStore,
  createSettingsStore,
  type SettingsStoreState,
} from './store/settingsStore'
export {
  dataActions,
  createDataActions,
  reloadAll,
  resetAll,
  uploadBrowserData,
} from './store/dataActions'
export { useSettings } from './hooks/useSettings'
export { useCrossTabSync } from './hooks/useCrossTabSync'
export type * from './types'
export { SampleDataButton } from './components/SampleDataButton'
