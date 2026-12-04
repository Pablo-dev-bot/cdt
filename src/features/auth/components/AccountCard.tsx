import { RiCloudLine, RiLogoutBoxRLine } from '@remixicon/react'
import { useState } from 'react'
import { env } from '@/shared/config'
import { fmt, t } from '@/shared/i18n'
import { Button, Card, toast } from '@/shared/ui'
import { authStore, useAuthStore } from '../store/authStore'

/** Cuenta (solo con proveedor remoto): correo de la sesión y cerrar sesión. */
export function AccountCard() {
  const user = useAuthStore((s) => s.user)
  const status = useAuthStore((s) => s.status)
  const [busy, setBusy] = useState(false)
  if (status !== 'signedIn' || !user) return null

  return (
    <Card>
      <h2 className="mb-2 font-semibold">{t.auth.account}</h2>
      <p className="text-sm">{fmt(t.auth.signedInAs, { email: user.email ?? t.units.empty })}</p>
      <p className="mt-1 flex items-start gap-1.5 text-xs text-fg-muted">
        <RiCloudLine size={16} aria-hidden="true" className="shrink-0" />
        {fmt(t.auth.cloudNote, {
          proveedor:
            env.VITE_DB_PROVIDER === 'neon'
              ? t.auth.providerNames.neon
              : t.auth.providerNames.supabase,
        })}
      </p>
      <Button
        variant="secondary"
        className="mt-4"
        loading={busy}
        onClick={() => {
          setBusy(true)
          authStore
            .getState()
            .signOut()
            .then(() => {
              toast.success(t.auth.signedOut)
            })
            .catch(() => {
              toast.error(t.auth.errors.unavailable)
            })
            .finally(() => {
              setBusy(false)
            })
        }}
      >
        <RiLogoutBoxRLine size={18} aria-hidden="true" />
        {t.auth.signOut}
      </Button>
    </Card>
  )
}
