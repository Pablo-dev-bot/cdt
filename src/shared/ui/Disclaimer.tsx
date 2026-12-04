import { RiInformationLine } from '@remixicon/react'
import { t } from '@/shared/i18n'

export function Disclaimer() {
  return (
    <p className="flex items-start justify-center gap-1.5 px-4 py-6 text-center text-xs text-fg-muted">
      <RiInformationLine size={16} aria-hidden="true" className="shrink-0" />
      <span>{t.app.disclaimer}</span>
    </p>
  )
}
