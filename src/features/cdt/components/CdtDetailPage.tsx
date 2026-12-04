import { RiEditLine, RiFileSearchLine, RiRefreshLine } from '@remixicon/react'
import { useNavigate, useParams } from 'react-router'
import { errorMessage, fmt, t } from '@/shared/i18n'
import { ButtonLink, EmptyState, ErrorState, ListSkeleton, Menu, PageHeader } from '@/shared/ui'
import { useCdtDetail } from '../hooks/useCdtDetail'
import { CdtDetailView } from './CdtDetailView'
import { useCdtActions } from './useCdtActions'

export function CdtDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { status, error, reload, detail } = useCdtDetail(id)
  const { menuItems, dialogs } = useCdtActions({
    includeView: false,
    onDeleted: () => void navigate('/cdts', { replace: true }),
  })

  if (status === 'error') {
    return (
      <ErrorState
        message={errorMessage(error)}
        onRetry={() => {
          void reload()
        }}
      />
    )
  }
  if (status !== 'ready') return <ListSkeleton rows={2} />
  if (!detail) {
    return (
      <EmptyState
        icon={RiFileSearchLine}
        title={t.cdt.detail.notFound}
        action={<ButtonLink to="/cdts">{t.common.back}</ButtonLink>}
      />
    )
  }

  const extra = menuItems(detail).filter((item) => item.id !== 'edit' && item.id !== 'renew')
  const bankName = detail.bank?.nombre ?? t.cdt.list.unknownBank

  return (
    <>
      <PageHeader
        title={t.pages.cdtDetail.title}
        description={t.pages.cdtDetail.description}
        actions={
          <>
            <ButtonLink to={`/cdts/${detail.cdt.id}/editar`} variant="secondary">
              <RiEditLine size={18} aria-hidden="true" />
              {t.common.edit}
            </ButtonLink>
            {detail.acciones.renovar && (
              <ButtonLink to={`/cdts/${detail.cdt.id}/renovar`}>
                <RiRefreshLine size={18} aria-hidden="true" />
                {t.cdt.actions.renew}
              </ButtonLink>
            )}
            <Menu label={fmt(t.common.moreActions, { nombre: bankName })} items={extra} />
          </>
        }
      />
      <CdtDetailView detail={detail} />
      {dialogs}
    </>
  )
}
