import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export interface TabItem<TId extends string> {
  id: TId
  label: string
  panel: ReactNode
}

interface TabsProps<TId extends string> {
  /** Nombre accesible del grupo de pestañas. */
  label: string
  tabs: readonly TabItem<TId>[]
  value: TId
  onChange: (id: TId) => void
}

/**
 * Pestañas (patrón WAI-ARIA tabs): flechas izquierda/derecha, Inicio y Fin
 * mueven y activan; solo la pestaña activa está en el orden de tabulación.
 */
export function Tabs<TId extends string>({ label, tabs, value, onChange }: TabsProps<TId>) {
  const baseId = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const index = Math.max(
    tabs.findIndex((tab) => tab.id === value),
    0,
  )

  const focusTab = (i: number) => {
    const tab = tabs[i]
    if (!tab) return
    onChange(tab.id)
    listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[i]?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = tabs.length - 1
    const next: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }
    const target = next[event.key]
    if (target === undefined) return
    event.preventDefault()
    focusTab(target)
  }

  return (
    <div>
      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="mb-4 inline-flex w-full rounded-xl bg-surface-muted p-1 sm:w-auto"
      >
        {tabs.map((tab, i) => {
          const selected = i === index
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => {
                onChange(tab.id)
              }}
              className={cn(
                'min-h-11 flex-1 rounded-lg px-4 text-sm font-semibold transition sm:flex-none',
                selected ? 'bg-surface text-fg shadow-sm' : 'text-fg-muted hover:text-fg',
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-panel-${tab.id}`}
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={i !== index}
        >
          {i === index && tab.panel}
        </div>
      ))}
    </div>
  )
}
