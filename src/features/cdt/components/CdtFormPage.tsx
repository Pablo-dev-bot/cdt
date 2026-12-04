import { RiBankLine, RiFileSearchLine } from '@remixicon/react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { accionesCdt, hoyIso } from '@/domain/finance'
import { useBanks } from '@/features/banks'
import { SampleDataButton } from '@/features/settings'
import { errorMessage, t } from '@/shared/i18n'
import { ButtonLink, EmptyState, ErrorState, ListSkeleton, PageHeader, toast } from '@/shared/ui'
import { useCdts } from '../hooks/useCdts'
import { applyPrefill, draftToFormValues, emptyCdtFormValues } from '../schemas'
import { cdtStore, cdtToDraft } from '../store/cdtStore'
import { CdtForm } from './CdtForm'

/** Crear (/cdts/nuevo) o editar (/cdts/:id/editar) un CDT. */
export function CdtFormPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const cdts = useCdts()
  const banks = useBanks()
  const copy = id ? t.pages.editCdt : t.pages.newCdt
  const header = <PageHeader title={copy.title} description={copy.description} />

  if (cdts.status === 'error' || banks.status === 'error') {
    return (
      <>
        {header}
        <ErrorState
          message={errorMessage(cdts.error ?? banks.error)}
          onRetry={() => {
            void cdts.reload()
            void banks.reload()
          }}
        />
      </>
    )
  }
  if (cdts.status !== 'ready' || banks.status !== 'ready') {
    return (
      <>
        {header}
        <ListSkeleton rows={1} />
      </>
    )
  }

  const existing = id ? cdts.cdts.find((c) => c.id === id) : undefined
  if (id && !existing) {
    return (
      <>
        {header}
        <EmptyState
          icon={RiFileSearchLine}
          title={t.cdt.detail.notFound}
          action={<ButtonLink to="/cdts">{t.common.back}</ButtonLink>}
        />
      </>
    )
  }

  if (banks.banks.length === 0) {
    return (
      <>
        {header}
        <EmptyState
          icon={RiBankLine}
          title={t.cdt.form.noBanks}
          description={t.cdt.form.noBanksDescription}
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              <ButtonLink to="/bancos/nuevo">{t.cdt.form.addBank}</ButtonLink>
              <SampleDataButton />
            </div>
          }
        />
      </>
    )
  }

  const preselected = banks.banks.find((b) => b.id === params.get('banco')) ?? banks.banks[0]
  const initialValues = existing
    ? draftToFormValues(cdtToDraft(existing))
    : applyPrefill(emptyCdtFormValues(hoyIso(), preselected), params)

  return (
    <>
      {header}
      <CdtForm
        key={existing?.id ?? 'nuevo'}
        banks={banks.banks}
        mode={existing ? 'edit' : 'create'}
        initialValues={initialValues}
        montoBloqueado={existing ? !accionesCdt(existing).editarMonto : false}
        onCancel={() => void navigate(-1)}
        onSubmit={async (draft) => {
          try {
            const saved = existing
              ? await cdtStore.getState().update(existing.id, draft)
              : await cdtStore.getState().create(draft)
            toast.success(existing ? t.cdt.actions.updated : t.cdt.actions.created)
            void navigate(`/cdts/${saved.id}`, { replace: true })
          } catch (error) {
            toast.error(errorMessage(error))
          }
        }}
      />
    </>
  )
}
