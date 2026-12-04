import { createStore } from 'zustand/vanilla'

export interface ToastItem {
  id: number
  message: string
  tone: 'success' | 'error'
}

export const toastStore = createStore<{ items: ToastItem[] }>()(() => ({ items: [] }))
let nextId = 1

function push(message: string, tone: ToastItem['tone']) {
  const id = nextId++
  toastStore.setState((s) => ({ items: [...s.items, { id, message, tone }] }))
  setTimeout(
    () => {
      dismissToast(id)
    },
    tone === 'error' ? 7000 : 4000,
  )
}

export function dismissToast(id: number) {
  toastStore.setState((s) => ({ items: s.items.filter((item) => item.id !== id) }))
}

/** Notificaciones breves. Uso: `toast.success(t.cdt.actions.created)`. */
export const toast = {
  success: (message: string) => {
    push(message, 'success')
  },
  error: (message: string) => {
    push(message, 'error')
  },
}
