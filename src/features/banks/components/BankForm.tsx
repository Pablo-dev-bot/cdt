import { zodResolver } from '@hookform/resolvers/zod'
import { RiCheckLine } from '@remixicon/react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { hoyIso } from '@/domain/finance'
import type { BankDraft } from '@/infrastructure/storage'
import { t } from '@/shared/i18n'
import {
  BANK_SWATCHES,
  Button,
  Card,
  Field,
  MoneyInput,
  PercentInput,
  TextInput,
} from '@/shared/ui'
import { bankFormSchema, type BankFormValues } from '../schemas'

interface BankFormProps {
  initialValues: BankFormValues
  onSubmit: (draft: BankDraft) => Promise<void> | void
  onCancel?: () => void
}

/** Formulario de banco. Al cambiar la tasa, la fecha de actualización pasa a hoy. */
export function BankForm({ initialValues, onSubmit, onCancel }: BankFormProps) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BankFormValues, unknown, BankDraft>({
    resolver: zodResolver(bankFormSchema),
    mode: 'onTouched',
    defaultValues: initialValues,
  })
  const color = useWatch({ control, name: 'color' })

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event)
      }}
    >
      <Card className="grid max-w-2xl gap-4 sm:grid-cols-[1fr_auto]">
        <Field label={t.bank.fields.name} error={errors.nombre?.message}>
          {(a11y) => <TextInput {...a11y} autoComplete="off" {...register('nombre')} />}
        </Field>
        <Field label={t.bank.fields.color} error={errors.color?.message}>
          {(a11y) => (
            <input
              {...a11y}
              type="color"
              className="h-11 w-full min-w-16 cursor-pointer rounded-xl border border-border-strong bg-surface p-1"
              {...register('color')}
            />
          )}
        </Field>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-xs text-fg-muted">{t.bank.hints.swatches}</legend>
          <div className="flex flex-wrap gap-2">
            {BANK_SWATCHES.map((swatch) => {
              const selected = color.toLowerCase() === swatch.hex
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  aria-label={swatch.name}
                  aria-pressed={selected}
                  onClick={() => {
                    setValue('color', swatch.hex, { shouldDirty: true, shouldValidate: true })
                  }}
                  className="grid size-11 place-items-center rounded-xl border border-border-strong"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-7 place-items-center rounded-lg text-white"
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {selected && <RiCheckLine size={18} />}
                  </span>
                </button>
              )
            })}
          </div>
        </fieldset>
        <Field label={t.bank.fields.rate} error={errors.tasa?.message} hint={t.bank.hints.rate}>
          {(a11y) => (
            <PercentInput
              {...a11y}
              {...register('tasa', {
                onChange: () => {
                  setValue('fechaActualizacionTasa', hoyIso())
                },
              })}
            />
          )}
        </Field>
        <Field
          label={t.bank.fields.rateUpdatedAt}
          error={errors.fechaActualizacionTasa?.message}
          hint={t.bank.hints.rateDate}
        >
          {(a11y) => <TextInput {...a11y} type="date" {...register('fechaActualizacionTasa')} />}
        </Field>
        <Field
          label={`${t.bank.fields.minimum} (${t.common.optional})`}
          error={errors.montoMinimo?.message}
          className="sm:col-span-2"
        >
          {(a11y) => (
            <Controller
              control={control}
              name="montoMinimo"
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
        <Field
          label={t.bank.fields.terms}
          error={errors.plazos?.message}
          hint={t.bank.hints.terms}
          className="sm:col-span-2"
        >
          {(a11y) => (
            <TextInput {...a11y} inputMode="numeric" autoComplete="off" {...register('plazos')} />
          )}
        </Field>
        <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
          {onCancel && (
            <Button variant="secondary" onClick={onCancel}>
              {t.common.cancel}
            </Button>
          )}
          <Button type="submit" loading={isSubmitting}>
            {isSubmitting ? t.common.saving : t.common.save}
          </Button>
        </div>
      </Card>
    </form>
  )
}
