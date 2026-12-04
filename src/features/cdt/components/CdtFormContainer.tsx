import { hoyIso, type CdtDraft } from '@/domain/finance'
import { useBanks } from '@/features/banks'
import type { InvestmentFormProps } from '@/shared/investments'
import { ListSkeleton } from '@/shared/ui'
import { draftToFormValues, emptyCdtFormValues } from '../schemas'
import { CdtForm } from './CdtForm'

/** `FormComponent` del contrato de inversión: CdtForm con su catálogo de bancos. */
export function CdtFormContainer({
  defaultValues,
  onSubmit,
  onCancel,
}: InvestmentFormProps<CdtDraft>) {
  const { banks, status } = useBanks()
  if (status !== 'ready') return <ListSkeleton rows={1} />
  const base = emptyCdtFormValues(hoyIso(), banks[0])
  const initialValues =
    defaultValues?.montoInvertido !== undefined
      ? { ...base, ...draftToFormValues({ ...formDefaults(base), ...defaultValues }) }
      : base
  return (
    <CdtForm
      banks={banks}
      mode={defaultValues ? 'edit' : 'create'}
      initialValues={initialValues}
      onSubmit={onSubmit}
      {...(onCancel ? { onCancel } : {})}
    />
  )
}

function formDefaults(base: ReturnType<typeof emptyCdtFormValues>): CdtDraft {
  return {
    bankId: base.bankId,
    montoInvertido: 0,
    tasaEA: 0,
    plazoDias: 0,
    fechaApertura: base.fechaApertura,
    periodicidadPago: base.periodicidadPago,
    baseDias: 360,
    renovacionAutomatica: false,
  }
}
