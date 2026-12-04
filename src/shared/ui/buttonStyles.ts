export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'

export const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-brand-fg hover:opacity-90',
  secondary: 'bg-surface-muted text-fg hover:bg-border',
  danger: 'bg-risk text-white hover:opacity-90 dark:text-slate-950',
  ghost: 'text-fg-muted hover:bg-surface-muted hover:text-fg',
}

export const buttonBase =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60'
