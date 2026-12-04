import { useSearchParams } from 'react-router'
import { useBanks } from '@/features/banks'
import { usePortfolioData } from '@/features/dashboard'
import { useSettings } from '@/features/settings'
import { errorMessage, t } from '@/shared/i18n'
import { ErrorState, ListSkeleton, PageHeader, Tabs } from '@/shared/ui'
import { simulatorDefaults } from '../lib/defaults'
import { BankComparison } from './BankComparison'
import { SavingsPlan } from './SavingsPlan'

type Vista = 'comparar' | 'plan'

/** Simulador: comparar bancos con el mismo CDT y plan de ahorro mensual. */
export function SimulatorPage() {
  const [params, setParams] = useSearchParams()
  const vista: Vista = params.get('vista') === 'plan' ? 'plan' : 'comparar'
  const portfolio = usePortfolioData()
  const settings = useSettings()
  const banks = useBanks()

  const header = (
    <PageHeader title={t.pages.simulator.title} description={t.pages.simulator.description} />
  )

  if (portfolio.status === 'error') {
    return (
      <>
        {header}
        <ErrorState message={errorMessage(portfolio.error)} onRetry={portfolio.reload} />
      </>
    )
  }
  if (!portfolio.data) {
    return (
      <>
        {header}
        <ListSkeleton rows={2} />
      </>
    )
  }

  const defaults = simulatorDefaults({
    resumen: portfolio.data.resumen,
    settings: settings.settings,
    banks: banks.banks,
  })

  return (
    <>
      {header}
      <Tabs<Vista>
        label={t.simulator.tabs}
        value={vista}
        onChange={(id) => {
          setParams(id === 'plan' ? { vista: 'plan' } : {}, { replace: true })
        }}
        tabs={[
          {
            id: 'comparar',
            label: t.simulator.compareTab,
            panel: <BankComparison initial={defaults.compare} />,
          },
          {
            id: 'plan',
            label: t.simulator.planTab,
            panel: <SavingsPlan initial={defaults.plan} meta={settings.settings.metaAhorro} />,
          },
        ]}
      />
    </>
  )
}
