import { RiUploadCloud2Line } from '@remixicon/react'
import { useEffect, useState } from 'react'
import { useBanks } from '@/features/banks'
import { useCdts } from '@/features/cdt'
import { readBrowserData } from '@/infrastructure/storage'
import { env } from '@/shared/config'
import { errorMessage, fmt, t } from '@/shared/i18n'
import { Button, Card, toast } from '@/shared/ui'
import { pendingUpload, type PendingUpload } from '../lib/pendingUpload'
import { uploadBrowserData } from '../store/dataActions'

/**
 * Con un proveedor remoto, ofrece subir a la cuenta los datos de este
 * navegador (modo local) que aún no están en ella. No los borra de aquí.
 */
export function CloudUploadCard() {
  const remote = env.VITE_DB_PROVIDER !== 'local'
  const [local, setLocal] = useState<PendingUpload | null>(null)
  const [busy, setBusy] = useState(false)
  const banks = useBanks()
  const cdts = useCdts()

  useEffect(() => {
    if (!remote) return
    readBrowserData()
      .then((backup) => {
        setLocal(backup ? { banks: backup.banks, cdts: backup.cdts } : null)
      })
      .catch(() => {
        setLocal(null)
      })
  }, [remote])

  if (!remote || !local || banks.status !== 'ready' || cdts.status !== 'ready') return null
  const pending = pendingUpload(local, { banks: banks.banks, cdts: cdts.cdts })
  if (pending.banks.length + pending.cdts.length === 0) return null

  return (
    <Card>
      <h2 className="mb-1 font-semibold">{t.cloud.uploadTitle}</h2>
      <p className="text-sm text-fg-muted">
        {fmt(t.cloud.uploadDescription, {
          bancos: pending.banks.length,
          cdts: pending.cdts.length,
        })}
      </p>
      <Button
        className="mt-4"
        loading={busy}
        onClick={() => {
          setBusy(true)
          uploadBrowserData(pending)
            .then((r) => {
              toast.success(fmt(t.cloud.uploaded, { bancos: r.banks, cdts: r.cdts }))
            })
            .catch((error: unknown) => {
              toast.error(errorMessage(error))
            })
            .finally(() => {
              setBusy(false)
            })
        }}
      >
        <RiUploadCloud2Line size={18} aria-hidden="true" />
        {t.cloud.upload}
      </Button>
    </Card>
  )
}
