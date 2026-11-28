import { BellRing, Pause, Play, Plus, Timer, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { StepTimer } from '@/domain/types'
import { formatTimerRange } from '@/lib/timers'
import { formatClock, remainingSec, timerStore, useTimers } from '@/lib/timerStore'
import { useNow } from '@/hooks/useNow'
import { cx } from './ui'

/** Button an einem Schritt: startet den erkannten Timer (bei Spannen die kürzere Zeit) */
export function TimerButton({
  timer,
  recipeId,
  recipeTitle,
  stepIndex,
  size = 'md',
}: {
  timer: StepTimer
  recipeId: string
  recipeTitle: string
  stepIndex: number
  size?: 'md' | 'lg'
}) {
  const timers = useTimers()
  const now = useNow(500)
  const running = timers.find((t) => t.recipeId === recipeId && t.stepIndex === stepIndex && t.label === timer.label)
  const start = () =>
    timerStore.start({ label: timer.label, durationSec: timer.durationSec, recipeId, recipeTitle, stepIndex })
  const lg = size === 'lg'
  if (running) {
    const rem = remainingSec(running, now)
    return (
      <span
        className={cx(
          'inline-flex items-center gap-2 rounded-full font-semibold tabular-nums',
          running.ringing ? 'animate-pulse bg-danger text-white' : 'bg-accent text-accent-ink',
          lg ? 'min-h-16 px-6 text-2xl' : 'min-h-10 px-3.5 text-sm',
        )}
      >
        {running.ringing ? <BellRing size={lg ? 26 : 16} /> : <Timer size={lg ? 26 : 16} />}
        {running.ringing ? 'Fertig!' : formatClock(rem)}
      </span>
    )
  }
  return (
    <button
      type="button"
      onClick={start}
      className={cx(
        'inline-flex items-center gap-2 rounded-full border-[1.5px] border-accent/50 bg-accent-soft font-semibold text-accent transition active:scale-95',
        lg ? 'min-h-16 px-6 text-xl' : 'min-h-10 px-3.5 text-sm',
      )}
    >
      <Timer size={lg ? 24 : 16} />
      {timer.label} · {formatTimerRange(timer)}
    </button>
  )
}

/** Laufende Timer – app-weit sichtbar, über der Navigation */
export function TimerDock({ position }: { position: 'above-nav' | 'bottom' | 'top' }) {
  const timers = useTimers()
  const now = useNow(250, timers.length > 0)
  if (!timers.length) return null
  return (
    <div
      className={cx(
        'pointer-events-none fixed inset-x-0 z-40 px-3',
        position === 'above-nav' && 'bottom-[calc(4.5rem+env(safe-area-inset-bottom))]',
        position === 'bottom' && 'bottom-[calc(0.75rem+env(safe-area-inset-bottom))]',
        position === 'top' && 'top-[calc(4.25rem+env(safe-area-inset-top))]',
      )}
      aria-live="polite"
    >
      <ul className="pointer-events-auto mx-auto flex max-w-2xl flex-col gap-2">
        {timers.map((t) => {
          const rem = remainingSec(t, now)
          const paused = t.endsAt == null
          const pct = Math.min(100, Math.max(0, 100 - (rem / t.durationSec) * 100))
          return (
            <li
              key={t.id}
              className={cx(
                'relative overflow-hidden rounded-2xl shadow-lift',
                t.ringing ? 'bg-danger text-white' : 'bg-ink text-bg',
              )}
            >
              {!t.ringing && <span className="absolute inset-y-0 left-0 bg-accent/35 transition-[width] duration-300" style={{ width: `${pct}%` }} />}
              <div className="relative flex items-center gap-2 py-1.5 pr-1.5 pl-4">
                {t.ringing ? <BellRing size={20} className="animate-bounce motion-reduce:animate-none" /> : <Timer size={18} className="opacity-80" />}
                <div className="min-w-0 flex-1">
                  <p className="text-xl leading-tight font-semibold tabular-nums">{t.ringing ? 'Zeit ist um!' : formatClock(rem)}</p>
                  <p className="truncate text-xs opacity-80">
                    {t.label}
                    {t.recipeTitle && (
                      <>
                        {' · '}
                        <Link to={`/recipe/${t.recipeId}`} className="underline-offset-2 hover:underline">
                          {t.recipeTitle}
                        </Link>
                      </>
                    )}
                  </p>
                </div>
                {!t.ringing && (
                  <button aria-label={paused ? 'Fortsetzen' : 'Pausieren'} onClick={() => (paused ? timerStore.resume(t.id) : timerStore.pause(t.id))} className="flex size-11 items-center justify-center rounded-full hover:bg-white/10">
                    {paused ? <Play size={20} /> : <Pause size={20} />}
                  </button>
                )}
                <button aria-label="Eine Minute mehr" onClick={() => timerStore.addMinute(t.id)} className="flex h-11 items-center gap-0.5 rounded-full px-2.5 text-sm font-semibold hover:bg-white/10">
                  <Plus size={16} />1
                </button>
                <button
                  aria-label={t.ringing ? 'Timer beenden' : 'Timer abbrechen'}
                  onClick={() => timerStore.remove(t.id)}
                  className={cx('flex size-11 items-center justify-center rounded-full', t.ringing ? 'bg-white text-danger' : 'hover:bg-white/10')}
                >
                  <X size={20} />
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
