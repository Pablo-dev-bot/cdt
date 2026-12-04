import { RiErrorWarningLine, RiRefreshLine } from '@remixicon/react'
import { t } from '@/shared/i18n'
import { Button } from './Button'
import { Card } from './Card'

interface ErrorStateProps {
  message: string
  onRetry?: () => void
}

/** Error de carga con opción de reintentar. */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <Card role="alert" className="flex flex-col items-center px-6 py-8 text-center">
      <RiErrorWarningLine size={32} aria-hidden="true" className="mb-3 text-risk" />
      <p className="font-semibold">{t.errors.unexpected}</p>
      <p className="mt-1 max-w-sm text-sm text-fg-muted">{message}</p>
      {onRetry && (
        <Button className="mt-5" onClick={onRetry}>
          <RiRefreshLine size={18} aria-hidden="true" />
          {t.common.retry}
        </Button>
      )}
    </Card>
  )
}
