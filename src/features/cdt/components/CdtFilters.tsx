import { ORDENES_CDT, type Bank, type EstadoCdt, type OrdenCdt } from '@/domain/finance'
import { ESTADOS_CDT } from '@/domain/investments'
import { t } from '@/shared/i18n'
import { Field, Select } from '@/shared/ui'

export interface CdtFilterValues {
  bankId: string
  estado: EstadoCdt | ''
  orden: OrdenCdt
}

interface CdtFiltersProps {
  banks: readonly Bank[]
  value: CdtFilterValues
  onChange: (value: CdtFilterValues) => void
}

export function CdtFilters({ banks, value, onChange }: CdtFiltersProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Field label={t.cdt.list.filterBank}>
        {(a11y) => (
          <Select
            {...a11y}
            value={value.bankId}
            onChange={(e) => {
              onChange({ ...value, bankId: e.target.value })
            }}
          >
            <option value="">{t.common.all}</option>
            {banks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nombre}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={t.cdt.list.filterStatus}>
        {(a11y) => (
          <Select
            {...a11y}
            value={value.estado}
            onChange={(e) => {
              const estado = ESTADOS_CDT.find((x) => x === e.target.value) ?? ''
              onChange({ ...value, estado })
            }}
          >
            <option value="">{t.common.all}</option>
            {ESTADOS_CDT.map((e) => (
              <option key={e} value={e}>
                {t.cdt.estado[e]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={t.cdt.list.sort} className="col-span-2 sm:col-span-1">
        {(a11y) => (
          <Select
            {...a11y}
            value={value.orden}
            onChange={(e) => {
              const orden = ORDENES_CDT.find((x) => x === e.target.value) ?? 'vencimiento'
              onChange({ ...value, orden })
            }}
          >
            {ORDENES_CDT.map((o) => (
              <option key={o} value={o}>
                {t.cdt.list.sortOptions[o]}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </div>
  )
}
