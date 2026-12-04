import { Link, type LinkProps } from 'react-router'
import { cn } from '@/shared/lib/cn'
import { buttonBase, buttonVariants, type ButtonVariant } from './buttonStyles'

interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant
}

/** Enlace con apariencia de botón (área táctil mínima de 44 px). */
export function ButtonLink({ variant = 'primary', className, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonBase, buttonVariants[variant], className)} {...props} />
}
