import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import type { Settings } from '@/domain/finance'
import { errorMessage, t } from '@/shared/i18n'
import { Button, Field, MoneyInput, PercentInput, toast } from '@/shared/ui'
import { settingsFormSchema, settingsToFormValues, type SettingsFormValues } from '../schemas'

interface ParamsFormProps {
  settings: Settings
  onSave: (settings: Settings) => Promise<unknown>
}

/** Inflación, aporte mensual y meta de ahorro. */
export function ParamsForm({ settings, onSave }: ParamsFormProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SettingsFormValues, unknown, Settings>({
    resolver: zodResolver(settingsFormSchema),
    mode: 'onTouched',
    defaultValues: settingsToFormValues(settings),
  })

  const submit = async (value: Settings) => {
    try {
      await onSave(value)
      reset(settingsToFormValues(value))
      toast.success(t.settings.params.saved)
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const money = (name: 'aporte' | 'meta', label: string, hint: string) => (
    <Field label={label} hint={hint} error={errors[name]?.message}>
      {(a11y) => (
        <Controller
          control={control}
          name={name}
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
  )

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void handleSubmit(submit)(event)
      }}
      className="grid gap-4 sm:grid-cols-3"
    >
      <Field
        label={t.settings.params.inflation}
        hint={t.settings.params.inflationHint}
        error={errors.inflacion?.message}
      >
        {(a11y) => <PercentInput {...a11y} {...register('inflacion')} />}
      </Field>
      {money('aporte', t.settings.params.contribution, t.settings.params.contributionHint)}
      {money('meta', t.settings.params.goal, t.settings.params.goalHint)}
      <div className="sm:col-span-3 sm:text-right">
        <Button
          type="submit"
          loading={isSubmitting}
          disabled={!isDirty}
          className="w-full sm:w-auto"
        >
          {isSubmitting ? t.common.saving : t.common.save}
        </Button>
      </div>
    </form>
  )
}
