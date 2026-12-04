import { useId, type ReactNode } from 'react'
import { RiErrorWarningLine } from '@remixicon/react'
import { cn } from '@/shared/lib/cn'

/** Props que un control recibe de `Field` para quedar asociado a su etiqueta y mensajes. */
export interface FieldControlProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

interface FieldProps {
  label: string
  hint?: ReactNode
  error?: string | undefined
  /** Aviso no bloqueante (ámbar). */
  warning?: string | undefined
  className?: string
  children: (control: FieldControlProps) => ReactNode
}

/** Etiqueta + control + ayuda/error, con los atributos ARIA conectados. */
export function Field({ label, hint, error, warning, className, children }: FieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const warningId = `${id}-warning`
  const describedBy =
    [error && errorId, !error && warning && warningId, hint && hintId].filter(Boolean).join(' ') ||
    undefined

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {error ? (
        <p id={errorId} className="flex items-center gap-1 text-xs font-medium text-risk">
          <RiErrorWarningLine size={14} aria-hidden="true" className="shrink-0" />
          {error}
        </p>
      ) : (
        warning && (
          <p id={warningId} className="flex items-center gap-1 text-xs font-medium text-warn">
            <RiErrorWarningLine size={14} aria-hidden="true" className="shrink-0" />
            {warning}
          </p>
        )
      )}
      {hint && (
        <p id={hintId} className="text-xs text-fg-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
