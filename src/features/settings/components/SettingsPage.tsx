import { AccountCard } from '@/features/auth'
import { errorMessage, t } from '@/shared/i18n'
import { Card, ErrorState, ListSkeleton, PageHeader } from '@/shared/ui'
import { useSettings } from '../hooks/useSettings'
import { CloudUploadCard } from './CloudUploadCard'
import { DataSection } from './DataSection'
import { ParamsForm } from './ParamsForm'
import { ThemeSelector } from './ThemeSelector'

export function SettingsPage() {
  const { settings, status, error, save, reload } = useSettings()

  return (
    <div className="space-y-4">
      <PageHeader title={t.pages.settings.title} description={t.pages.settings.description} />

      <AccountCard />
      <CloudUploadCard />

      <Card>
        <h2 className="mb-4 font-semibold">{t.settings.params.title}</h2>
        {status === 'error' ? (
          <ErrorState
            message={errorMessage(error)}
            onRetry={() => {
              void reload()
            }}
          />
        ) : status !== 'ready' ? (
          <ListSkeleton rows={1} />
        ) : (
          <ParamsForm key={JSON.stringify(settings)} settings={settings} onSave={save} />
        )}
      </Card>

      <Card>
        <ThemeSelector />
      </Card>

      <Card>
        <h2 className="mb-4 font-semibold">{t.settings.data.title}</h2>
        <DataSection />
      </Card>
    </div>
  )
}
