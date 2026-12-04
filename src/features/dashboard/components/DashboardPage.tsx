import { RiAddLine, RiErrorWarningLine, RiLineChartLine } from '@remixicon/react'
import { Suspense } from 'react'
import { SampleDataButton } from '@/features/settings'
import { errorMessage, t } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { useDashboardWidgets, type WidgetSize } from '@/shared/modules'
import { ButtonLink, Card, EmptyState, ErrorBoundary, ErrorState, PageHeader } from '@/shared/ui'
import { PortfolioContext } from '../hooks/portfolioContext'
import { usePortfolioData } from '../hooks/usePortfolioData'

const sizeClass: Record<WidgetSize, string> = {
  sm: 'col-span-1',
  md: 'col-span-2',
  lg: 'col-span-2 lg:col-span-3',
  full: 'col-span-2 lg:col-span-4',
}

const skeletonHeight: Record<WidgetSize, string> = {
  sm: 'h-28',
  md: 'h-40',
  lg: 'h-64',
  full: 'h-64',
}

function WidgetSkeleton({ size }: { size: WidgetSize }) {
  return <div className={cn('animate-pulse rounded-2xl bg-surface-muted', skeletonHeight[size])} />
}

function WidgetError() {
  return (
    <Card className="flex h-full items-center gap-2 text-sm text-fg-muted">
      <RiErrorWarningLine size={18} aria-hidden="true" className="shrink-0 text-risk" />
      {t.dashboard.widgetError}
    </Card>
  )
}

/**
 * Dashboard: no conoce ningún widget ni tipo de inversión. Calcula el
 * portafolio con las fuentes registradas y renderiza los widgets registrados,
 * cada uno aislado (Suspense + ErrorBoundary) para que uno roto no afecte al resto.
 */
export function DashboardPage() {
  const widgets = useDashboardWidgets()
  const { status, error, reload, data } = usePortfolioData()
  const hasPositions = (data?.posiciones.length ?? 0) > 0

  const newButton = (
    <ButtonLink to="/cdts/nuevo">
      <RiAddLine size={18} aria-hidden="true" />
      {t.nav.newCdt}
    </ButtonLink>
  )

  return (
    <>
      <PageHeader
        title={t.pages.dashboard.title}
        description={t.pages.dashboard.description}
        actions={hasPositions ? newButton : undefined}
      />

      {status === 'error' ? (
        <ErrorState message={errorMessage(error)} onRetry={reload} />
      ) : !data ? (
        <div
          role="status"
          aria-label={t.common.loading}
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <div className="col-span-2 lg:col-span-4">
            <WidgetSkeleton size="full" />
          </div>
          {[0, 1, 2, 3].map((i) => (
            <WidgetSkeleton key={i} size="sm" />
          ))}
        </div>
      ) : !hasPositions ? (
        <EmptyState
          icon={RiLineChartLine}
          title={t.dashboard.onboardingTitle}
          description={t.dashboard.onboardingDescription}
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              {newButton}
              <SampleDataButton />
            </div>
          }
        />
      ) : widgets.length === 0 ? (
        <EmptyState icon={RiLineChartLine} title={t.dashboard.noWidgets} />
      ) : (
        <PortfolioContext value={data}>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {widgets.map(({ id, size, Component }) => (
              <div key={id} className={cn('min-w-0 empty:hidden', sizeClass[size])}>
                <ErrorBoundary fallback={<WidgetError />}>
                  <Suspense fallback={<WidgetSkeleton size={size} />}>
                    <Component />
                  </Suspense>
                </ErrorBoundary>
              </div>
            ))}
          </div>
        </PortfolioContext>
      )}
    </>
  )
}
