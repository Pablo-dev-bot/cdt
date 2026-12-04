import {
  RiDeleteBin2Line,
  RiDownload2Line,
  RiInformationLine,
  RiUpload2Line,
} from '@remixicon/react'
import { useRef, useState } from 'react'
import { hoyIso } from '@/domain/finance'
import { isLocalStoragePersistent } from '@/infrastructure/storage'
import { env } from '@/shared/config'
import { errorMessage, fmt, t } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { downloadJson } from '@/shared/lib/download'
import { Button, ConfirmDialog, toast } from '@/shared/ui'
import { dataActions } from '../store/dataActions'
import { SampleDataButton } from './SampleDataButton'

type Pending = { kind: 'import'; fileName: string; data: unknown } | { kind: 'clear' } | null

/** Respaldo, importación, datos de ejemplo y borrado total. */
export function DataSection() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Pending>(null)
  const [busy, setBusy] = useState<'export' | 'confirm' | null>(null)
  const persistent = env.VITE_DB_PROVIDER !== 'local' || isLocalStoragePersistent()

  const exportBackup = () => {
    setBusy('export')
    dataActions
      .exportBackup()
      .then((backup) => {
        downloadJson(`mis-cdt-respaldo-${hoyIso()}.json`, backup)
        toast.success(t.settings.data.exported)
      })
      .catch((e: unknown) => {
        toast.error(errorMessage(e))
      })
      .finally(() => {
        setBusy(null)
      })
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const data: unknown = JSON.parse(await file.text())
      setPending({ kind: 'import', fileName: file.name, data })
    } catch {
      toast.error(t.settings.data.invalidFile)
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const confirm = () => {
    if (!pending) return
    setBusy('confirm')
    const action =
      pending.kind === 'import'
        ? dataActions
            .importBackup(pending.data)
            .then((r) => fmt(t.settings.data.imported, { bancos: r.banks, cdts: r.cdts }))
        : dataActions.clearAll().then(() => t.settings.data.cleared)
    action
      .then((message) => {
        toast.success(message)
        setPending(null)
      })
      .catch((e: unknown) => {
        toast.error(errorMessage(e))
      })
      .finally(() => {
        setBusy(null)
      })
  }

  return (
    <div className="space-y-4">
      {env.VITE_DB_PROVIDER === 'local' && (
        <p
          className={cn(
            'flex items-start gap-2 rounded-xl p-3 text-sm',
            persistent ? 'bg-surface-muted text-fg-muted' : 'bg-warn/10 font-medium text-warn',
          )}
        >
          <RiInformationLine size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
          {persistent ? t.settings.data.local : t.settings.data.notPersistent}
        </p>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="secondary" loading={busy === 'export'} onClick={exportBackup}>
          <RiDownload2Line size={18} aria-hidden="true" />
          {t.settings.data.export}
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            fileRef.current?.click()
          }}
        >
          <RiUpload2Line size={18} aria-hidden="true" />
          {t.settings.data.import}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void onFile(e.target.files?.[0])
          }}
        />
      </div>

      <div className="space-y-1 border-t border-border pt-4">
        <SampleDataButton />
        <p className="text-xs text-fg-muted">{t.settings.data.sampleHint}</p>
      </div>

      <div className="border-t border-border pt-4">
        <Button
          variant="ghost"
          className="text-risk"
          onClick={() => {
            setPending({ kind: 'clear' })
          }}
        >
          <RiDeleteBin2Line size={18} aria-hidden="true" />
          {t.settings.data.clear}
        </Button>
      </div>

      <ConfirmDialog
        open={pending?.kind === 'import'}
        title={t.settings.data.confirmImportTitle}
        description={fmt(t.settings.data.confirmImportBody, {
          archivo: pending?.kind === 'import' ? pending.fileName : '',
        })}
        confirmLabel={t.settings.data.import}
        loading={busy === 'confirm'}
        onConfirm={confirm}
        onCancel={() => {
          setPending(null)
        }}
      />
      <ConfirmDialog
        open={pending?.kind === 'clear'}
        title={t.settings.data.confirmClearTitle}
        description={t.settings.data.confirmClearBody}
        confirmLabel={t.settings.data.clear}
        loading={busy === 'confirm'}
        onConfirm={confirm}
        onCancel={() => {
          setPending(null)
        }}
      />
    </div>
  )
}
