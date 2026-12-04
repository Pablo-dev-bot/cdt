import { RiErrorWarningLine, RiRefreshLine } from '@remixicon/react'
import { isRouteErrorResponse, useRouteError } from 'react-router'
import { t } from '@/shared/i18n'
import { Card } from '@/shared/ui'

/** Error inesperado al cargar o renderizar una pantalla, con opción de reintentar. */
export function RouteError() {
  const error = useRouteError()
  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : null

  return (
    <div className="mx-auto max-w-md p-4 pt-16">
      <Card role="alert" className="text-center">
        <RiErrorWarningLine size={32} aria-hidden="true" className="mx-auto mb-3 text-risk" />
        <h1 className="text-lg font-semibold">{t.errors.unexpected}</h1>
        {detail && <p className="mt-1 text-sm break-words text-fg-muted">{detail}</p>}
        <button
          type="button"
          onClick={() => {
            window.location.reload()
          }}
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-fg"
        >
          <RiRefreshLine size={18} aria-hidden="true" />
          {t.errors.retry}
        </button>
      </Card>
    </div>
  )
}
