import { RiLineChartLine } from '@remixicon/react'

interface LogoProps {
  /** `lg`: versión grande de la pantalla de ingreso. */
  size?: 'md' | 'lg'
}

export function Logo({ size = 'md' }: LogoProps) {
  const large = size === 'lg'
  return (
    <span
      className={
        large
          ? 'grid size-12 place-items-center rounded-2xl bg-brand text-brand-fg'
          : 'grid size-8 place-items-center rounded-lg bg-brand text-brand-fg'
      }
    >
      <RiLineChartLine size={large ? 26 : 18} aria-hidden="true" />
    </span>
  )
}
