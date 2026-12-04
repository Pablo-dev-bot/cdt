import { useSyncExternalStore } from 'react'

export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

/** Clave en localStorage. index.html la lee antes de pintar para evitar parpadeo. */
export const THEME_STORAGE_KEY = 'invens-cdt:theme'

const listeners = new Set<() => void>()

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return stored === 'light' || stored === 'dark' ? stored : 'system'
  } catch {
    return 'system'
  }
}

function systemPrefersDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
}

export function resolveTheme(preference: ThemePreference, prefersDark: boolean): ResolvedTheme {
  if (preference === 'system') return prefersDark ? 'dark' : 'light'
  return preference
}

function applyTheme(): void {
  const resolved = resolveTheme(readPreference(), systemPrefersDark())
  document.documentElement.classList.toggle('dark', resolved === 'dark')
}

function emit(): void {
  applyTheme()
  listeners.forEach((listener) => {
    listener()
  })
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null
  media?.addEventListener('change', emit)
  return () => {
    listeners.delete(listener)
    media?.removeEventListener('change', emit)
  }
}

function getSnapshot(): string {
  return `${readPreference()}|${systemPrefersDark() ? 'dark' : 'light'}`
}

export function setThemePreference(preference: ThemePreference): void {
  try {
    if (preference === 'system') localStorage.removeItem(THEME_STORAGE_KEY)
    else localStorage.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    // Sin localStorage (modo privado): el tema solo dura esta sesión.
  }
  emit()
}

/** Preferencia de tema (claro/oscuro/sistema) sincronizada con <html class="dark">. */
export function useTheme() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => 'system|light')
  const [preference, system] = snapshot.split('|') as [ThemePreference, ResolvedTheme]
  const resolved = resolveTheme(preference, system === 'dark')
  return { preference, resolved, setPreference: setThemePreference }
}
