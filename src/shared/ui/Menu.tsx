import { RiMore2Fill, type RemixiconComponentType } from '@remixicon/react'
import { useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'

export interface MenuItem {
  id: string
  label: string
  icon: RemixiconComponentType
  onSelect: () => void
  tone?: 'default' | 'risk'
}

interface MenuProps {
  /** Nombre accesible del botón, p. ej. "Más acciones para CDT Banco A". */
  label: string
  items: readonly MenuItem[]
}

/** Menú de acciones (patrón menu button): flechas, Escape y clic fuera lo cierran. */
export function Menu({ label, items }: MenuProps) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const root = rootRef.current
    root?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()

    const onPointerDown = (event: PointerEvent) => {
      if (root && event.target instanceof Node && !root.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  const close = () => {
    setOpen(false)
    buttonRef.current?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const menuItems = [
      ...(rootRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []),
    ]
    const index = menuItems.indexOf(document.activeElement as HTMLElement)
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      menuItems[(index + 1) % menuItems.length]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      menuItems[(index - 1 + menuItems.length) % menuItems.length]?.focus()
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div ref={rootRef} className="relative" onKeyDown={open ? onKeyDown : undefined}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          setOpen((v) => !v)
        }}
        className="grid size-11 place-items-center rounded-xl text-fg-muted transition hover:bg-surface-muted hover:text-fg"
      >
        <RiMore2Fill size={20} aria-hidden="true" />
      </button>
      {open && (
        <ul
          id={menuId}
          role="menu"
          aria-label={label}
          className="absolute right-0 z-30 mt-1 min-w-48 overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-lg"
        >
          {items.map(({ id, label: itemLabel, icon: Icon, onSelect, tone = 'default' }) => (
            <li key={id} role="none">
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  setOpen(false)
                  onSelect()
                }}
                className={cn(
                  'flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm hover:bg-surface-muted focus:bg-surface-muted focus:outline-none',
                  tone === 'risk' && 'text-risk',
                )}
              >
                <Icon size={18} aria-hidden="true" />
                {itemLabel}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
