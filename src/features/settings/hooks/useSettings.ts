import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { settingsStore, useSettingsStore } from '../store/settingsStore'

/** Ajustes del usuario (inflación, aporte, meta); dispara la carga la primera vez. */
export function useSettings() {
  const state = useSettingsStore(
    useShallow((s) => ({ settings: s.settings, status: s.status, error: s.error })),
  )

  useEffect(() => {
    if (settingsStore.getState().status === 'idle') void settingsStore.getState().load()
  }, [])

  return {
    ...state,
    save: settingsStore.getState().save,
    reload: () => settingsStore.getState().load({ force: true }),
  }
}
