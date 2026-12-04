import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { cdtStore, useCdtStore } from '../store/cdtStore'

/** Lista de CDT; dispara la carga la primera vez que se usa. */
export function useCdts() {
  const state = useCdtStore(
    useShallow((s) => ({ cdts: s.items, status: s.status, error: s.error })),
  )

  useEffect(() => {
    if (cdtStore.getState().status === 'idle') void cdtStore.getState().load()
  }, [])

  return {
    ...state,
    reload: () => cdtStore.getState().load({ force: true }),
  }
}
