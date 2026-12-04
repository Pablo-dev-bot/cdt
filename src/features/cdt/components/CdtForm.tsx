import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { Bank, CdtDraft, EstadoCdt, Periodicidad } from '@/domain/finance'
import { ESTADOS_CDT, PERIODICIDADES } from '@/domain/investments'
import { fmt, t } from '@/shared/i18n'
import { formatPesos, formatTasaEA } from '@/shared/lib/format'
import { porcentajeInput } from '@/shared/lib/parse'
import {
  Button,
  Card,
  Field,
  MoneyInput,
  PercentInput,
  Select,
  Switch,
  Textarea,
  TextInput,
} from '@/shared/ui'
import { calcularAyudasFormulario } from '../hooks/useCdtFormHints'
import { useCdtPreview } from '../hooks/useCdtPreview'
import { cdtFormSchema, type CdtFormValues } from '../schemas'
import { CdtPreviewCard } from './CdtPreviewCard'

export interface CdtFormProps {
  banks: readonly Bank[]
  mode: 'create' | 'edit'
  /** Valores iniciales completos (edición) o parciales (creación). */
  initialValues: CdtFormValues
  /** Monto de solo lectura (CDT ya renovado). */
  montoBloqueado?: boolean
  onSubmit: (draft: CdtDraft) => Promise<void> | void
  onCancel?: () => void
}

/**
 * Formulario de CDT con vista previa en vivo. No calcula: delega en
 * `useCdtPreview` y `calcularAyudasFormulario`, que llaman al dominio.
 */
export function CdtForm({
  banks,
  mode,
  initialValues,
  montoBloqueado = false,
  onSubmit,
  onCancel,
}: CdtFormProps) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getFieldState,
    formState: { errors, isSubmitting },
  } = useForm<CdtFormValues, unknown, CdtDraft>({
    resolver: zodResolver(cdtFormSchema),
    mode: 'onTouched',
    defaultValues: initialValues,
  })

  const values = useWatch({ control })
  const current = { ...initialValues, ...values }
  const preview = useCdtPreview(current)
  const hints = calcularAyudasFormulario(current, banks)

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event)
      }}
      className="grid gap-4 lg:grid-cols-[1fr_20rem] lg:items-start"
    >
      <Card className="grid gap-4 sm:grid-cols-2">
        <Field label={t.cdt.fields.bank} error={errors.bankId?.message} className="sm:col-span-2">
          {(a11y) => (
            <Select
              {...a11y}
              {...register('bankId', {
                onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
                  const bank = banks.find((b) => b.id === event.target.value)
                  if (bank && mode === 'create' && !getFieldState('tasa').isDirty) {
                    setValue('tasa', porcentajeInput(bank.tasaEA))
                  }
                },
              })}
            >
              <option value="" disabled>
                {t.cdt.form.selectBank}
              </option>
              {banks.map((bank) => (
                <option key={bank.id} value={bank.id}>
                  {bank.nombre}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field
          label={t.cdt.fields.amount}
          error={errors.monto?.message}
          warning={
            hints.bajoMinimo === null
              ? undefined
              : fmt(t.cdt.hints.belowMinimum, { monto: formatPesos(hints.bajoMinimo) })
          }
          hint={
            montoBloqueado
              ? t.cdt.hints.amountLocked
              : mode === 'edit'
                ? t.cdt.hints.amountEdit
                : t.cdt.hints.amount
          }
          className="sm:col-span-2"
        >
          {(a11y) => (
            <Controller
              control={control}
              name="monto"
              render={({ field }) => (
                <MoneyInput
                  {...a11y}
                  ref={field.ref}
                  name={field.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  readOnly={montoBloqueado}
                  className="text-lg font-semibold"
                />
              )}
            />
          )}
        </Field>

        <Field
          label={t.cdt.fields.rate}
          error={errors.tasa?.message}
          hint={
            hints.bank
              ? fmt(t.cdt.hints.bankRate, { tasa: formatTasaEA(hints.bank.tasaEA) })
              : t.cdt.hints.rate
          }
        >
          {(a11y) => <PercentInput {...a11y} {...register('tasa')} />}
        </Field>

        <Field label={t.cdt.fields.term} error={errors.plazoDias?.message} hint={t.cdt.hints.term}>
          {(a11y) => (
            <>
              <TextInput
                {...a11y}
                inputMode="numeric"
                list={`${a11y.id}-plazos`}
                autoComplete="off"
                {...register('plazoDias')}
              />
              <datalist id={`${a11y.id}-plazos`}>
                {hints.plazosSugeridos.map((plazo) => (
                  <option key={plazo} value={plazo} />
                ))}
              </datalist>
            </>
          )}
        </Field>

        <Field label={t.cdt.fields.openingDate} error={errors.fechaApertura?.message}>
          {(a11y) => <TextInput {...a11y} type="date" {...register('fechaApertura')} />}
        </Field>

        <Field label={t.cdt.fields.payment} error={errors.periodicidadPago?.message}>
          {(a11y) => (
            <Select {...a11y} {...register('periodicidadPago')}>
              {PERIODICIDADES.map((p: Periodicidad) => (
                <option key={p} value={p}>
                  {t.cdt.periodicidad[p]}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field label={t.cdt.fields.dayBase} hint={t.cdt.hints.dayBase}>
          {(a11y) => (
            <Select {...a11y} {...register('baseDias')}>
              <option value="360">{t.cdt.base['360']}</option>
              <option value="365">{t.cdt.base['365']}</option>
            </Select>
          )}
        </Field>

        {mode === 'edit' && (
          <Field label={t.cdt.fields.status}>
            {(a11y) => (
              <Select {...a11y} {...register('estado')}>
                {ESTADOS_CDT.map((e: EstadoCdt) => (
                  <option key={e} value={e}>
                    {t.cdt.estado[e]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}

        <Switch
          id="cdt-auto-renew"
          label={t.cdt.fields.autoRenew}
          className="sm:col-span-2"
          {...register('renovacionAutomatica')}
        />

        <Field
          label={`${t.cdt.fields.notes} (${t.common.optional})`}
          error={errors.notas?.message}
          className="sm:col-span-2"
        >
          {(a11y) => <Textarea {...a11y} rows={2} {...register('notas')} />}
        </Field>
      </Card>

      <CdtPreviewCard preview={preview} className="lg:col-start-2 lg:row-span-2 lg:row-start-1" />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end lg:col-start-1">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            {t.common.cancel}
          </Button>
        )}
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting
            ? t.common.saving
            : mode === 'create'
              ? t.cdt.form.submitCreate
              : t.cdt.form.submitEdit}
        </Button>
      </div>
    </form>
  )
}
