import { useEffect } from 'react'
import { LOCAL_DATA_KEY } from '@/infrastructure/storage'
import { reloadAll } from '../store/dataActions'

/** Si otra pestaña modifica los datos locales, recarga los stores de esta. */
export function useCrossTabSync(): void {
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === LOCAL_DATA_KEY || event.key === null) void reloadAll()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('storage', onStorage)
    }
  }, [])
}
