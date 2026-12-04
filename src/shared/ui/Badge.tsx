import type { RemixiconComponentType } from '@remixicon/react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type Tone = 'gain' | 'warn' | 'risk' | 'neutral' | 'brand'

const tones: Record<Tone, string> = {
  gain: 'text-gain bg-gain/10',
  warn: 'text-warn bg-warn/10',
  risk: 'text-risk bg-risk/10',
  neutral: 'text-fg-muted bg-surface-muted',
  brand: 'text-brand bg-brand/10',
}

interface BadgeProps {
  tone?: Tone
  /** El color nunca va solo: siempre con ícono y texto. */
  icon?: RemixiconComponentType
  children: ReactNode
  className?: string
}

export function Badge({ tone = 'neutral', icon: Icon, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
        tones[tone],
        className,
      )}
    >
      {Icon && <Icon size={14} aria-hidden="true" />}
      {children}
    </span>
  )
}
