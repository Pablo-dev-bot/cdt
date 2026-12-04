import { RiAddLine, RiBankLine, RiDeleteBinLine, RiEditLine, RiSafe2Line } from '@remixicon/react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { SampleDataButton } from '@/features/settings'
import { errorMessage, fmt, t } from '@/shared/i18n'
import {
  ButtonLink,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  ListSkeleton,
  PageHeader,
  toast,
  type MenuItem,
} from '@/shared/ui'
import { useBankList, type BankListItem } from '../hooks/useBankList'
import { banksStore } from '../store/banksStore'
import { BankCard } from './BankCard'

export function BanksPage() {
  const navigate = useNavigate()
  const { items, status, error, reload } = useBankList()
  const [toDelete, setToDelete] = useState<BankListItem | null>(null)
  const [busy, setBusy] = useState(false)

  const addButton = (
    <ButtonLink to="/bancos/nuevo">
      <RiAddLine size={18} aria-hidden="true" />
      {t.bank.list.add}
    </ButtonLink>
  )

  const actions = (item: BankListItem): MenuItem[] => [
    {
      id: 'edit',
      label: t.common.edit,
      icon: RiEditLine,
      onSelect: () => void navigate(`/bancos/${item.bank.id}/editar`),
    },
    {
      id: 'cdts',
      label: t.nav.cdts,
      icon: RiSafe2Line,
      onSelect: () => void navigate(`/cdts?banco=${encodeURIComponent(item.bank.id)}`),
    },
    {
      id: 'delete',
      label: t.common.delete,
      icon: RiDeleteBinLine,
      tone: 'risk',
      onSelect: () => {
        if (item.cantidadCdts > 0) toast.error(t.bank.actions.inUse)
        else setToDelete(item)
      },
    },
  ]

  const confirmDelete = () => {
    if (!toDelete) return
    setBusy(true)
    banksStore
      .getState()
      .remove(toDelete.bank.id)
      .then(() => {
        toast.success(t.bank.actions.deleted)
        setToDelete(null)
      })
      .catch((e: unknown) => {
        toast.error(
          typeof e === 'object' && e !== null && 'code' in e && e.code === 'conflict'
            ? t.bank.actions.inUse
            : errorMessage(e),
        )
      })
      .finally(() => {
        setBusy(false)
      })
  }

  return (
    <>
      <PageHeader
        title={t.pages.banks.title}
        description={t.pages.banks.description}
        actions={items.length > 0 ? addButton : undefined}
      />
      {status === 'error' ? (
        <ErrorState
          message={errorMessage(error)}
          onRetry={() => {
            void reload()
          }}
        />
      ) : status !== 'ready' ? (
        <ListSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={RiBankLine}
          title={t.bank.list.empty}
          description={t.bank.list.emptyDescription}
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              {addButton}
              <SampleDataButton />
            </div>
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.bank.id} className="min-w-0">
              <BankCard item={item} actions={actions(item)} />
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={toDelete !== null}
        title={fmt(t.bank.actions.confirmDeleteTitle, { nombre: toDelete?.bank.nombre ?? '' })}
        description={t.bank.actions.confirmDeleteBody}
        confirmLabel={t.common.delete}
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => {
          setToDelete(null)
        }}
      />
    </>
  )
}
