import type { RemixiconComponentType } from '@remixicon/react'
import type { ReactNode } from 'react'
import { Card } from './Card'

interface EmptyStateProps {
  icon: RemixiconComponentType
  title: string
  description?: string
  /** Llamado a la acción (botón o enlace). */
  action?: ReactNode
  /** Nivel del título: h1 si el estado vacío es todo el contenido de la página. */
  headingLevel?: 1 | 2
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  headingLevel = 2,
}: EmptyStateProps) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2'
  return (
    <Card className="flex flex-col items-center px-6 py-10 text-center">
      <span className="mb-4 grid size-14 place-items-center rounded-full bg-surface-muted text-brand">
        <Icon size={28} aria-hidden="true" />
      </span>
      <Heading className="text-lg font-semibold">{title}</Heading>
      {description && <p className="mt-1 max-w-sm text-sm text-fg-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </Card>
  )
}
