import {
  RiComputerLine,
  RiMoonLine,
  RiSunLine,
  type RemixiconComponentType,
} from '@remixicon/react'
import { useTheme, type ThemePreference } from '@/shared/hooks/useTheme'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'

const options: { value: ThemePreference; label: string; icon: RemixiconComponentType }[] = [
  { value: 'light', label: t.theme.light, icon: RiSunLine },
  { value: 'dark', label: t.theme.dark, icon: RiMoonLine },
  { value: 'system', label: t.theme.system, icon: RiComputerLine },
]

export function ThemeSelector() {
  const { preference, setPreference } = useTheme()

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{t.theme.toggle}</legend>
      <div className="grid grid-cols-3 gap-2">
        {options.map(({ value, label, icon: Icon }) => (
          <label
            key={value}
            className={cn(
              'flex min-h-11 cursor-pointer flex-col items-center gap-1 rounded-xl border border-border p-3 text-xs font-medium',
              'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand',
              preference === value && 'border-brand bg-surface-muted',
            )}
          >
            <input
              type="radio"
              name="theme"
              value={value}
              checked={preference === value}
              onChange={() => {
                setPreference(value)
              }}
              className="sr-only"
            />
            <Icon size={20} aria-hidden="true" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
