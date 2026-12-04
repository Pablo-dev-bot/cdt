import { RiCheckboxCircleLine, RiCloseLine, RiErrorWarningLine } from '@remixicon/react'
import { useStore } from 'zustand'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { dismissToast, toastStore } from './toast'

/** Región de notificaciones (aria-live). Va una sola vez en el layout. */
export function Toaster() {
  const items = useStore(toastStore, (s) => s.items)
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6"
    >
      {items.map(({ id, message, tone }) => {
        const Icon = tone === 'success' ? RiCheckboxCircleLine : RiErrorWarningLine
        return (
          <div
            key={id}
            role={tone === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl bg-fg px-4 py-3 text-sm text-canvas shadow-lg"
          >
            <Icon
              size={20}
              aria-hidden="true"
              className={cn('shrink-0', tone === 'success' ? 'text-gain' : 'text-risk')}
            />
            <span className="flex-1">{message}</span>
            <button
              type="button"
              aria-label={t.common.close}
              onClick={() => {
                dismissToast(id)
              }}
              className="grid size-8 place-items-center rounded-lg opacity-80 hover:opacity-100"
            >
              <RiCloseLine size={18} aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
