import { NavLink } from 'react-router'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { useNavItems } from '@/shared/modules'

const MAX_MOBILE_ITEMS = 5

/** Navegación inferior del celular: máximo 5 destinos, al alcance del pulgar. */
export function BottomNav() {
  const items = useNavItems()
    .filter((item) => item.mobile)
    .slice(0, MAX_MOBILE_ITEMS)

  return (
    <nav
      aria-label={t.app.bottomNavigation}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {items.map(({ id, to, label, icon: Icon }) => (
          <li key={id} className="flex-1">
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition',
                  isActive ? 'text-brand' : 'text-fg-muted hover:text-fg',
                )
              }
            >
              <Icon size={22} aria-hidden="true" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
