import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

import { buttonBase, buttonVariants, type ButtonVariant } from './buttonStyles'

interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant
  loading?: boolean
}

/** Botón accesible (44 px de alto mínimo). `loading` lo deshabilita y lo anuncia. */
export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  className,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled === true || loading}
      aria-busy={loading || undefined}
      className={cn(buttonBase, buttonVariants[variant], className)}
      {...props}
    >
      {children}
    </button>
  )
}
