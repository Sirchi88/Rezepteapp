import { NavLink } from 'react-router-dom'
import { BookOpen, PlusCircle, Settings, ShoppingBasket } from 'lucide-react'
import { cx } from './ui'
import { useShopping } from '@/hooks/data'

const ITEMS = [
  { to: '/', label: 'Sammlung', icon: BookOpen, end: true },
  { to: '/add', label: 'Hinzufügen', icon: PlusCircle },
  { to: '/shopping', label: 'Einkauf', icon: ShoppingBasket },
  { to: '/settings', label: 'Einstellungen', icon: Settings },
]

export function BottomNav() {
  const openCount = (useShopping() ?? []).filter((i) => !i.checked).length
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
                  <span className={cx('relative flex h-8 w-14 items-center justify-center rounded-full transition', isActive && 'bg-accent-soft')}>
                    <Icon size={22} strokeWidth={isActive ? 2.3 : 1.9} />
                    {to === '/shopping' && openCount > 0 && (
                      <span className="absolute -top-1 right-1.5 min-w-5 rounded-full bg-accent px-1 text-center text-[0.7rem] leading-5 font-semibold text-accent-ink">
                        {openCount}
                      </span>
                    )}
                  </span>
                  {label}
                  {to === '/shopping' && openCount > 0 && <span className="sr-only">, {openCount} offen</span>}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
