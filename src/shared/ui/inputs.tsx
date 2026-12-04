import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { formatPesosInput } from '@/shared/lib/parse'

export const inputClass =
  'bg-surface border-border-strong text-fg placeholder:text-fg-muted/70 min-h-11 w-full rounded-xl border px-3 text-base sm:text-sm ' +
  'focus:border-brand focus:outline-none focus-visible:outline-2 focus-visible:outline-brand ' +
  'aria-[invalid=true]:border-risk disabled:cursor-not-allowed disabled:opacity-60'

export function TextInput({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(inputClass, className)} {...props} />
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(inputClass, 'min-h-20 py-2', className)} {...props} />
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(inputClass, 'pr-8', className)} {...props} />
}

interface AdornedInputProps extends Omit<ComponentProps<'input'>, 'prefix'> {
  prefix?: ReactNode
  suffix?: ReactNode
}

/** Input con prefijo/sufijo visual ($ o %), que no forma parte del valor. */
export function AdornedInput({ prefix, suffix, className, ...props }: AdornedInputProps) {
  return (
    <div className="relative">
      {prefix != null && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-fg-muted"
        >
          {prefix}
        </span>
      )}
      <input
        className={cn(
          inputClass,
          'tabular',
          prefix != null && 'pl-7',
          suffix != null && 'pr-9',
          className,
        )}
        {...props}
      />
      {suffix != null && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-fg-muted"
        >
          {suffix}
        </span>
      )}
    </div>
  )
}

interface MoneyInputProps extends Omit<ComponentProps<'input'>, 'onChange' | 'value'> {
  value: string
  onChange: (value: string) => void
}

/** Monto en pesos: teclado numérico y puntos de miles mientras se escribe. */
export function MoneyInput({ value, onChange, ...props }: MoneyInputProps) {
  return (
    <AdornedInput
      prefix="$"
      inputMode="numeric"
      autoComplete="off"
      value={value}
      onChange={(event) => {
        onChange(formatPesosInput(event.target.value))
      }}
      {...props}
    />
  )
}

/** Porcentaje: teclado decimal (acepta coma o punto). */
export function PercentInput(props: ComponentProps<'input'>) {
  return <AdornedInput suffix="%" inputMode="decimal" autoComplete="off" {...props} />
}

interface SwitchProps extends Omit<ComponentProps<'input'>, 'type'> {
  label: string
  description?: string
}

/** Interruptor accesible (checkbox con role="switch"). */
export function Switch({ label, description, className, id, ...props }: SwitchProps) {
  return (
    <label
      htmlFor={id}
      className={cn('flex min-h-11 cursor-pointer items-center justify-between gap-4', className)}
    >
      <span>
        <span className="text-sm font-medium">{label}</span>
        {description && <span className="block text-xs text-fg-muted">{description}</span>}
      </span>
      <input id={id} type="checkbox" role="switch" className="peer sr-only" {...props} />
      <span
        aria-hidden="true"
        className="relative h-6 w-11 shrink-0 rounded-full bg-border-strong transition peer-checked:bg-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5"
      />
    </label>
  )
}
