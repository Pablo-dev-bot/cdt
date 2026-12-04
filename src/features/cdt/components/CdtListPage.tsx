import { RiAddLine, RiFilterOffLine, RiSafe2Line } from '@remixicon/react'
import { useSearchParams } from 'react-router'
import { ORDENES_CDT } from '@/domain/finance'
import { ESTADOS_CDT } from '@/domain/investments'
import { SampleDataButton } from '@/features/settings'
import { errorMessage, fmt, t } from '@/shared/i18n'
import { Button, ButtonLink, EmptyState, ErrorState, ListSkeleton, PageHeader } from '@/shared/ui'
import { useCdtList } from '../hooks/useCdtList'
import { CdtCard } from './CdtCard'
import { CdtFilters, type CdtFilterValues } from './CdtFilters'
import { useCdtActions } from './useCdtActions'

/** Lee los filtros desde la URL (?banco=&estado=&orden=) para poder compartirlos y volver atrás. */
function useFilterParams(): [CdtFilterValues, (v: CdtFilterValues) => void] {
  const [params, setParams] = useSearchParams()
  const value: CdtFilterValues = {
    bankId: params.get('banco') ?? '',
    estado: ESTADOS_CDT.find((e) => e === params.get('estado')) ?? '',
    orden: ORDENES_CDT.find((o) => o === params.get('orden')) ?? 'vencimiento',
  }
  const set = (v: CdtFilterValues) => {
    const next = new URLSearchParams()
    if (v.bankId) next.set('banco', v.bankId)
    if (v.estado) next.set('estado', v.estado)
    if (v.orden !== 'vencimiento') next.set('orden', v.orden)
    setParams(next, { replace: true })
  }
  return [value, set]
}

export function CdtListPage() {
  const [filters, setFilters] = useFilterParams()
  const list = useCdtList({
    bankId: filters.bankId || undefined,
    estado: filters.estado || undefined,
    orden: filters.orden,
  })
  const { menuItems, dialogs } = useCdtActions()

  const newButton = (
    <ButtonLink to="/cdts/nuevo">
      <RiAddLine size={18} aria-hidden="true" />
      {t.nav.newCdt}
    </ButtonLink>
  )

  return (
    <>
      <PageHeader
        title={t.pages.cdts.title}
        description={t.pages.cdts.description}
        actions={list.total > 0 ? newButton : undefined}
      />

      {list.status === 'error' ? (
        <ErrorState
          message={errorMessage(list.error)}
          onRetry={() => {
            void list.reload()
          }}
        />
      ) : list.status !== 'ready' ? (
        <ListSkeleton />
      ) : list.total === 0 ? (
        <EmptyState
          icon={RiSafe2Line}
          title={t.cdt.list.empty}
          description={t.cdt.list.emptyDescription}
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              {newButton}
              <SampleDataButton />
            </div>
          }
        />
      ) : (
        <div className="space-y-4">
          <CdtFilters banks={list.banks} value={filters} onChange={setFilters} />
          <p className="text-sm text-fg-muted" aria-live="polite">
            {fmt(t.cdt.list.count, { n: list.items.length })}
          </p>
          {list.items.length === 0 ? (
            <EmptyState
              icon={RiFilterOffLine}
              title={t.cdt.list.emptyFiltered}
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setFilters({ bankId: '', estado: '', orden: filters.orden })
                  }}
                >
                  {t.cdt.list.clearFilters}
                </Button>
              }
            />
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {list.items.map((item) => (
                <li key={item.cdt.id} className="min-w-0">
                  <CdtCard item={item} actions={menuItems(item)} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {dialogs}
    </>
  )
}
