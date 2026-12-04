import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { banksStore, useBanksStore } from '../store/banksStore'

/** Catálogo de bancos ordenado por nombre; dispara la carga la primera vez. */
export function useBanks() {
  const state = useBanksStore(
    useShallow((s) => ({ banks: s.items, status: s.status, error: s.error })),
  )

  useEffect(() => {
    if (banksStore.getState().status === 'idle') void banksStore.getState().load()
  }, [])

  return {
    ...state,
    reload: () => banksStore.getState().load({ force: true }),
  }
}
