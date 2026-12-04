import { RiMoonLine, RiSunLine } from '@remixicon/react'
import { useTheme } from '@/shared/hooks/useTheme'
import { t } from '@/shared/i18n'

/** Alterna rápido entre claro y oscuro. La opción "sistema" está en Ajustes. */
export function ThemeToggle() {
  const { resolved, setPreference } = useTheme()
  const isDark = resolved === 'dark'
  const Icon = isDark ? RiSunLine : RiMoonLine

  return (
    <button
      type="button"
      onClick={() => {
        setPreference(isDark ? 'light' : 'dark')
      }}
      aria-label={isDark ? t.theme.light : t.theme.dark}
      title={t.theme.toggle}
      className="grid size-11 place-items-center rounded-xl text-fg-muted transition hover:bg-surface-muted hover:text-fg"
    >
      <Icon size={20} aria-hidden="true" />
    </button>
  )
}
