import { RiCalculatorLine } from '@remixicon/react'
import { featureFlags } from '@/shared/config'
import { t } from '@/shared/i18n'
import type { AppModule } from '@/shared/modules'

export const simulatorModule: AppModule = {
  id: 'simulator',
  enabled: featureFlags.simulator,
  routes: [
    {
      path: 'simulador',
      lazy: async () => ({ Component: (await import('./components/SimulatorPage')).SimulatorPage }),
    },
  ],
  navItems: [
    {
      id: 'simulator',
      to: '/simulador',
      label: t.nav.simulator,
      icon: RiCalculatorLine,
      order: 40,
      mobile: true,
    },
  ],
  widgets: [],
}
