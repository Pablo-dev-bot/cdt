import { NavLink } from 'react-router'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { useNavItems } from '@/shared/modules'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'

export function SideNav() {
  const items = useNavItems()

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-surface p-4 md:flex">
      <div className="mb-8 flex items-center gap-2 px-2">
        <Logo />
        <div>
          <p className="leading-tight font-bold">{t.app.name}</p>
          <p className="text-xs text-fg-muted">{t.app.tagline}</p>
        </div>
      </div>
      <nav aria-label={t.app.mainNavigation} className="flex-1">
        <ul className="space-y-1">
          {items.map(({ id, to, label, icon: Icon }) => (
            <li key={id}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition',
                    isActive
                      ? 'bg-surface-muted text-brand'
                      : 'text-fg-muted hover:bg-surface-muted hover:text-fg',
                  )
                }
              >
                <Icon size={20} aria-hidden="true" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <ThemeToggle />
    </aside>
  )
}
