import {
  RiCloseCircleLine,
  RiDeleteBinLine,
  RiEditLine,
  RiEyeLine,
  RiRefreshLine,
} from '@remixicon/react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { errorMessage, t } from '@/shared/i18n'
import { ConfirmDialog, toast, type MenuItem } from '@/shared/ui'
import type { CdtListItem } from '../hooks/useCdtList'
import { cdtStore } from '../store/cdtStore'

type Pending = { kind: 'cancel' | 'delete'; id: string } | null

/**
 * Acciones de un CDT (ver, editar, renovar, cancelar, eliminar) con sus
 * confirmaciones. Devuelve los ítems del menú y los diálogos a renderizar.
 */
export function useCdtActions(options: { onDeleted?: () => void; includeView?: boolean } = {}) {
  const { onDeleted, includeView = true } = options
  const navigate = useNavigate()
  const [pending, setPending] = useState<Pending>(null)
  const [busy, setBusy] = useState(false)

  const menuItems = (item: CdtListItem): MenuItem[] => {
    const id = item.cdt.id
    const items: MenuItem[] = []
    if (includeView) {
      items.push({
        id: 'view',
        label: t.common.view,
        icon: RiEyeLine,
        onSelect: () => void navigate(`/cdts/${id}`),
      })
    }
    items.push({
      id: 'edit',
      label: t.common.edit,
      icon: RiEditLine,
      onSelect: () => void navigate(`/cdts/${id}/editar`),
    })
    if (item.acciones.renovar) {
      items.push({
        id: 'renew',
        label: t.cdt.actions.renew,
        icon: RiRefreshLine,
        onSelect: () => void navigate(`/cdts/${id}/renovar`),
      })
    }
    if (item.acciones.cancelar) {
      items.push({
        id: 'cancel',
        label: t.cdt.actions.cancel,
        icon: RiCloseCircleLine,
        onSelect: () => {
          setPending({ kind: 'cancel', id })
        },
      })
    }
    items.push({
      id: 'delete',
      label: t.cdt.actions.delete,
      icon: RiDeleteBinLine,
      tone: 'risk',
      onSelect: () => {
        setPending({ kind: 'delete', id })
      },
    })
    return items
  }

  const confirm = () => {
    if (!pending) return
    setBusy(true)
    const action =
      pending.kind === 'cancel'
        ? cdtStore
            .getState()
            .cancel(pending.id)
            .then(() => t.cdt.actions.cancelled)
        : cdtStore
            .getState()
            .remove(pending.id)
            .then(() => {
              onDeleted?.()
              return t.cdt.actions.deleted
            })
    action
      .then((message) => {
        toast.success(message)
        setPending(null)
      })
      .catch((error: unknown) => {
        toast.error(errorMessage(error))
      })
      .finally(() => {
        setBusy(false)
      })
  }

  const dialogs: ReactNode = (
    <>
      <ConfirmDialog
        open={pending?.kind === 'cancel'}
        title={t.cdt.actions.confirmCancelTitle}
        description={t.cdt.actions.confirmCancelBody}
        confirmLabel={t.cdt.actions.cancel}
        variant="primary"
        loading={busy}
        onConfirm={confirm}
        onCancel={() => {
          setPending(null)
        }}
      />
      <ConfirmDialog
        open={pending?.kind === 'delete'}
        title={t.cdt.actions.confirmDeleteTitle}
        description={t.cdt.actions.confirmDeleteBody}
        confirmLabel={t.cdt.actions.delete}
        loading={busy}
        onConfirm={confirm}
        onCancel={() => {
          setPending(null)
        }}
      />
    </>
  )

  return { menuItems, dialogs }
}
