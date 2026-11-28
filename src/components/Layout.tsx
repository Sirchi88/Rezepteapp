import { Outlet, useLocation } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { TimerDock } from './Timers'
import { PwaPrompts } from './PwaPrompts'

/** Routen ohne Bottom-Navigation (eigene Aktionsleiste bzw. Vollbild) */
const HIDE_NAV = [/^\/recipe\/new/, /^\/recipe\/review/, /^\/recipe\/[^/]+\/edit/, /^\/recipe\/[^/]+\/cook/]

export function Layout() {
  const { pathname } = useLocation()
  const showNav = !HIDE_NAV.some((re) => re.test(pathname))
  return (
    <div className="min-h-dvh">
      <main className={showNav ? 'pb-24' : ''}>
        <Outlet />
      </main>
      <PwaPrompts />
      {showNav && <BottomNav />}
      <TimerDock position={/\/cook$/.test(pathname) ? 'top' : showNav ? 'above-nav' : 'bottom'} />
    </div>
  )
}

export function PageHeader({ title, subtitle, action, eyebrow }: { title: React.ReactNode; subtitle?: string; action?: React.ReactNode; eyebrow?: string }) {
  return (
    <header className="pt-safe mx-auto max-w-2xl px-5 pt-8 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div>
          {eyebrow && <p className="eyebrow mb-2">— {eyebrow}</p>}
          <h1 className="text-[2rem] [hyphens:manual]">{title}</h1>
          {subtitle && <p className="mt-1 text-ink-soft">{subtitle}</p>}
        </div>
        {action}
      </div>
    </header>
  )
}
