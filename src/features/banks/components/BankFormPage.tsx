import { RiFileSearchLine } from '@remixicon/react'
import { useNavigate, useParams } from 'react-router'
import { hoyIso } from '@/domain/finance'
import { errorMessage, t } from '@/shared/i18n'
import { ButtonLink, EmptyState, ErrorState, ListSkeleton, PageHeader, toast } from '@/shared/ui'
import { useBanks } from '../hooks/useBanks'
import { bankToFormValues, emptyBankFormValues } from '../schemas'
import { banksStore } from '../store/banksStore'
import { BankForm } from './BankForm'

/** Crear (/bancos/nuevo) o editar (/bancos/:id/editar) un banco. */
export function BankFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { banks, status, error, reload } = useBanks()
  const copy = id ? t.pages.editBank : t.pages.newBank
  const header = <PageHeader title={copy.title} description={copy.description} />

  if (status === 'error') {
    return (
      <>
        {header}
        <ErrorState
          message={errorMessage(error)}
          onRetry={() => {
            void reload()
          }}
        />
      </>
    )
  }
  if (status !== 'ready') return <ListSkeleton rows={1} />

  const existing = id ? banks.find((b) => b.id === id) : undefined
  if (id && !existing) {
    return (
      <>
        {header}
        <EmptyState
          icon={RiFileSearchLine}
          title={t.storageErrors.not_found}
          action={<ButtonLink to="/bancos">{t.common.back}</ButtonLink>}
        />
      </>
    )
  }

  return (
    <>
      {header}
      <BankForm
        key={existing?.id ?? 'nuevo'}
        initialValues={existing ? bankToFormValues(existing) : emptyBankFormValues(hoyIso())}
        onCancel={() => void navigate(-1)}
        onSubmit={async (draft) => {
          try {
            if (existing) await banksStore.getState().update(existing.id, draft)
            else await banksStore.getState().create(draft)
            toast.success(existing ? t.bank.actions.updated : t.bank.actions.created)
            void navigate('/bancos', { replace: true })
          } catch (e) {
            toast.error(errorMessage(e))
          }
        }}
      />
    </>
  )
}
