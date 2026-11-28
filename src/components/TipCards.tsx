import { useRef, useState } from 'react'
import { Lightbulb, X } from 'lucide-react'
import type { RecipeTip } from '@/domain/types'
import { cx } from './ui'

/** Einzelne Tipp-Karte: wegwischen (seitlich) oder per X ausblenden */
function TipCard({ tip, onDismiss }: { tip: RecipeTip; onDismiss: () => void }) {
  const [dx, setDx] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const start = useRef<number | null>(null)
  const dismiss = () => {
    setLeaving(true)
    setTimeout(onDismiss, 220)
  }
  return (
    <li
      className={cx('relative touch-pan-y select-none transition-[opacity,transform] duration-200', leaving && 'opacity-0')}
      style={{
        transform: leaving ? `translateX(${dx < 0 ? -110 : 110}%)` : `translateX(${dx}px)`,
        transition: start.current != null ? 'none' : undefined,
      }}
      onPointerDown={(e) => {
        start.current = e.clientX
        ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
      }}
      onPointerMove={(e) => start.current != null && setDx(e.clientX - start.current)}
      onPointerUp={() => {
        start.current = null
        if (Math.abs(dx) > 90) dismiss()
        else setDx(0)
      }}
      onPointerCancel={() => {
        start.current = null
        setDx(0)
      }}
    >
      <div className="flex items-start gap-3 rounded-[var(--radius-card)] bg-ai-soft p-4 pr-2" style={{ opacity: 1 - Math.min(Math.abs(dx) / 300, 0.6) }}>
        <Lightbulb size={20} className="mt-0.5 shrink-0 text-ai" />
        <p className="flex-1 leading-relaxed">{tip.text}</p>
        <button
          type="button"
          aria-label="Tipp ausblenden"
          onClick={dismiss}
          className="-mt-1 flex size-10 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-surface/60"
        >
          <X size={18} />
        </button>
      </div>
    </li>
  )
}

export function TipCards({ tips, onDismiss, title = 'Tipps der KI' }: { tips: RecipeTip[]; onDismiss: (id: string) => void; title?: string }) {
  const visible = tips.filter((t) => !t.dismissed)
  if (!visible.length) return null
  return (
    <section aria-label={title}>
      <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-ink-soft">
        <span className="text-ai">✦</span> {title}
        <span className="sr-only">– zum Ausblenden zur Seite wischen oder X antippen</span>
      </p>
      <ul className="space-y-2.5">
        {visible.map((t) => (
          <TipCard key={t.id} tip={t} onDismiss={() => onDismiss(t.id)} />
        ))}
      </ul>
    </section>
  )
}
