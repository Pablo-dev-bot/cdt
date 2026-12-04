import { t } from '@/shared/i18n'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'

/** Barra superior (solo celular; en escritorio el logo vive en la barra lateral). */
export function TopBar() {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-surface/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
      <div className="flex h-14 items-center gap-2">
        <Logo />
        <span className="font-bold">{t.app.name}</span>
      </div>
      <ThemeToggle />
    </header>
  )
}
