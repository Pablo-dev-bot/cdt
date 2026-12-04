import { RiCompass3Line } from '@remixicon/react'
import { t } from '@/shared/i18n'
import { ButtonLink, EmptyState } from '@/shared/ui'

export function NotFoundPage() {
  return (
    <EmptyState
      icon={RiCompass3Line}
      headingLevel={1}
      title={t.pages.notFound.title}
      description={t.pages.notFound.description}
      action={<ButtonLink to="/">{t.pages.notFound.action}</ButtonLink>}
    />
  )
}
