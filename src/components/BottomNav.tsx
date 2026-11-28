import { NavLink } from 'react-router-dom'
import { BookOpen, PlusCircle, Settings, ShoppingBasket } from 'lucide-react'
import { cx } from './ui'

const ITEMS = [
  { to: '/', label: 'Sammlung', icon: BookOpen, end: true },
  { to: '/add', label: 'Hinzufügen', icon: PlusCircle },
  { to: '/shopping', label: 'Einkauf', icon: ShoppingBasket },
  { to: '/settings', label: 'Einstellungen', icon: Settings },
]

export function BottomNav() {
  return (
    <nav
      aria-label="Hauptnavigation"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/92 backdrop-blur-md"
    >
      <ul className="mx-auto flex max-w-2xl">
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cx(
                  'flex min-h-16 flex-col items-center justify-center gap-0.5 text-[0.75rem] font-medium transition',
                  isActive ? 'text-accent' : 'text-ink-faint hover:text-ink-soft',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className={cx('flex h-8 w-14 items-center justify-center rounded-full transition', isActive && 'bg-accent-soft')}>
                    <Icon size={22} strokeWidth={isActive ? 2.3 : 1.9} />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
