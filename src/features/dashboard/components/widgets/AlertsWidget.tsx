import { RiAlarmWarningLine, RiArrowRightSLine, RiErrorWarningFill } from '@remixicon/react'
import { useId } from 'react'
import { Link } from 'react-router'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { Card } from '@/shared/ui'
import { usePortfolio } from '../../hooks/portfolioContext'
import { alertText } from '../../lib/alertText'

/** Alertas del portafolio. No ocupa espacio si no hay ninguna. */
export function AlertsWidget() {
  const { alertas } = usePortfolio()
  const titleId = useId()
  if (alertas.length === 0) return null

  return (
    <Card aria-labelledby={titleId} className="p-0 sm:p-0">
      <h2 id={titleId} className="px-4 pt-4 font-semibold sm:px-5">
        {t.dashboard.alerts.title}
      </h2>
      <ul className="divide-y divide-border">
        {alertas.map((vista, i) => {
          const risk = vista.alerta.severidad === 'risk'
          const Icon = risk ? RiErrorWarningFill : RiAlarmWarningLine
          return (
            <li key={`${vista.alerta.tipo}-${String(i)}`}>
              <Link
                to={vista.path}
                className="flex min-h-11 items-start gap-3 px-4 py-3 transition hover:bg-surface-muted sm:px-5"
              >
                <Icon
                  size={20}
                  aria-hidden="true"
                  className={cn('mt-0.5 shrink-0', risk ? 'text-risk' : 'text-warn')}
                />
                <span className="flex-1 text-sm">
                  <span className={cn('font-semibold', risk ? 'text-risk' : 'text-warn')}>
                    {risk ? t.dashboard.alerts.risk : t.dashboard.alerts.warn}:{' '}
                  </span>
                  {alertText(vista)}
                </span>
                <RiArrowRightSLine
                  size={20}
                  aria-hidden="true"
                  className="shrink-0 text-fg-muted"
                />
                <span className="sr-only">{t.dashboard.alerts.view}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
