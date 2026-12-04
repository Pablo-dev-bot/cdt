import { RiBugLine } from '@remixicon/react'
import { useAuthStore } from '@/features/auth'
import { useBanksStore } from '@/features/banks'
import { useCdtStore } from '@/features/cdt'
import { useSettingsStore } from '@/features/settings'
import { env, featureFlags } from '@/shared/config'
import { t } from '@/shared/i18n'

/**
 * Panel de depuración (VITE_FF_DEBUG_PANEL=true): proveedor, sesión y estado de
 * los stores. Pensado para desarrollo; apagado por defecto.
 */
export function DebugPanel() {
  const auth = useAuthStore((s) => s.status)
  const cdts = useCdtStore((s) => `${s.status} · ${String(s.items.length)}`)
  const banks = useBanksStore((s) => `${s.status} · ${String(s.items.length)}`)
  const settings = useSettingsStore((s) => s.status)
  if (!featureFlags.debugPanel) return null

  const rows: [string, string][] = [
    [t.debug.mode, import.meta.env.MODE],
    [t.debug.provider, env.VITE_DB_PROVIDER],
    [t.debug.auth, auth],
    [t.debug.cdts, cdts],
    [t.debug.banks, banks],
    [t.debug.settings, settings],
  ]

  return (
    <details className="fixed bottom-20 left-3 z-40 rounded-xl border border-border bg-surface p-2 text-xs shadow-lg md:bottom-3">
      <summary className="flex min-h-8 cursor-pointer items-center gap-1 font-medium text-fg-muted">
        <RiBugLine size={14} aria-hidden="true" />
        {t.debug.title}
      </summary>
      <dl className="mt-2 grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-fg-muted">{label}</dt>
            <dd className="tabular">{value}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}
