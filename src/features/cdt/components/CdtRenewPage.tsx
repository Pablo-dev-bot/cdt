import { zodResolver } from '@hookform/resolvers/zod'
import { RiFileSearchLine, RiRefreshLine } from '@remixicon/react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router'
import type { Cdt, Bank } from '@/domain/finance'
import { errorMessage, fmt, t } from '@/shared/i18n'
import { formatFecha, formatPesos, formatTasaEA } from '@/shared/lib/format'
import { porcentajeInput } from '@/shared/lib/parse'
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  Field,
  ListSkeleton,
  MoneyInput,
  PageHeader,
  PercentInput,
  StatRow,
  Switch,
  TextInput,
  toast,
} from '@/shared/ui'
import { useCdtDetail } from '../hooks/useCdtDetail'
import { calcularRenovacion } from '../hooks/useRenewPreview'
import { renewFormSchema, type RenewFormOutput, type RenewFormValues } from '../schemas'
import { cdtStore } from '../store/cdtStore'

export function CdtRenewPage() {
  const { id = '' } = useParams()
  const { status, error, reload, detail } = useCdtDetail(id)
  const header = (
    <PageHeader title={t.pages.renewCdt.title} description={t.pages.renewCdt.description} />
  )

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
  if (status !== 'ready') return <ListSkeleton rows={2} />
  if (!detail?.acciones.renovar) {
    return (
      <>
        {header}
        <EmptyState
          icon={RiFileSearchLine}
          title={detail ? t.cdt.renew.notAllowed : t.cdt.detail.notFound}
          action={<ButtonLink to={detail ? `/cdts/${id}` : '/cdts'}>{t.common.back}</ButtonLink>}
        />
      </>
    )
  }

  return (
    <>
      {header}
      <RenewForm cdt={detail.cdt} bank={detail.bank} />
    </>
  )
}

function RenewForm({ cdt, bank }: { cdt: Cdt; bank: Bank | undefined }) {
  const navigate = useNavigate()
  const initialValues: RenewFormValues = {
    tasa: porcentajeInput(bank?.tasaEA ?? cdt.tasaEA),
    plazoDias: String(cdt.plazoDias),
    aporte: '',
    reinvertir: true,
    fechaApertura: cdt.fechaVencimiento,
  }
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RenewFormValues, unknown, RenewFormOutput>({
    resolver: zodResolver(renewFormSchema),
    mode: 'onTouched',
    defaultValues: initialValues,
  })
  const values = { ...initialValues, ...useWatch({ control }) }
  const preview = calcularRenovacion(cdt, values)

  const submit = async (output: RenewFormOutput) => {
    try {
      const { nuevo } = await cdtStore.getState().renew(cdt.id, output)
      toast.success(t.cdt.actions.renewed)
      void navigate(`/cdts/${nuevo.id}`, { replace: true })
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void handleSubmit(submit)(event)
      }}
      className="grid gap-4 lg:grid-cols-[1fr_20rem] lg:items-start"
    >
      <Card className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t.cdt.renew.newRate}
          error={errors.tasa?.message}
          hint={bank ? fmt(t.cdt.hints.bankRate, { tasa: formatTasaEA(bank.tasaEA) }) : undefined}
        >
          {(a11y) => <PercentInput {...a11y} {...register('tasa')} />}
        </Field>
        <Field label={t.cdt.renew.newTerm} error={errors.plazoDias?.message}>
          {(a11y) => <TextInput {...a11y} inputMode="numeric" {...register('plazoDias')} />}
        </Field>
        <Field
          label={`${t.cdt.renew.extra} (${t.common.optional})`}
          error={errors.aporte?.message}
          hint={t.cdt.renew.extraHint}
        >
          {(a11y) => (
            <Controller
              control={control}
              name="aporte"
              render={({ field }) => (
                <MoneyInput
                  {...a11y}
                  ref={field.ref}
                  name={field.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />
          )}
        </Field>
        <Field label={t.cdt.renew.openingDate} error={errors.fechaApertura?.message}>
          {(a11y) => <TextInput {...a11y} type="date" {...register('fechaApertura')} />}
        </Field>
        <Switch
          id="renew-reinvest"
          label={t.cdt.renew.reinvest}
          className="sm:col-span-2"
          {...register('reinvertir')}
        />
      </Card>

      <Card
        aria-live="polite"
        className="lg:sticky lg:top-8 lg:col-start-2 lg:row-span-2 lg:row-start-1"
      >
        <h2 className="mb-2 font-semibold">{t.cdt.renew.summary}</h2>
        <dl className="divide-y divide-border">
          <StatRow label={t.cdt.renew.capital} value={formatPesos(preview.capitalAnterior)} />
          <StatRow
            label={t.cdt.renew.interest}
            value={`+${formatPesos(preview.interesesNetos)}`}
            tone="gain"
          />
          <StatRow label={t.cdt.renew.extra} value={`+${formatPesos(preview.aporte)}`} />
          <StatRow
            label={t.cdt.renew.newCapital}
            value={formatPesos(preview.nuevoCapital)}
            emphasis
          />
          {preview.fechaVencimiento && (
            <StatRow
              label={t.cdt.fields.maturityDate}
              value={formatFecha(preview.fechaVencimiento)}
            />
          )}
          {preview.rendimientoNuevo && (
            <StatRow
              label={t.cdt.preview.net}
              value={`+${formatPesos(preview.rendimientoNuevo.neto)}`}
              tone="gain"
            />
          )}
        </dl>
      </Card>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end lg:col-start-1">
        <Button variant="secondary" onClick={() => void navigate(-1)}>
          {t.common.cancel}
        </Button>
        <Button type="submit" loading={isSubmitting}>
          <RiRefreshLine size={18} aria-hidden="true" />
          {t.cdt.renew.submit}
        </Button>
      </div>
    </form>
  )
}
