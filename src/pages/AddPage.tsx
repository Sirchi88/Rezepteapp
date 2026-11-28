import { DemoNote } from '@/demo/DemoNote'
import { Link } from 'react-router-dom'
import { Camera, ChevronRight, Mic, PenLine } from 'lucide-react'
import type { ReactNode } from 'react'
import { PageHeader } from '@/components/Layout'
import { cx } from '@/components/ui'

function Option({
  to,
  icon,
  title,
  text,
  disabled,
}: {
  to: string
  icon: ReactNode
  title: string
  text: string
  disabled?: string
}) {
  const content = (
    <>
      <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-serif text-xl font-semibold">{title}</span>
        <span className="block text-ink-soft">{text}</span>
        {disabled && <span className="mt-1 inline-block rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-ink-faint">{disabled}</span>}
      </span>
      {!disabled && <ChevronRight className="text-ink-faint" />}
    </>
  )
  const cls = cx('flex items-center gap-4 rounded-[var(--radius-card)] bg-surface p-5 shadow-soft transition', !disabled && 'hover:shadow-lift active:scale-[0.99]', disabled && 'opacity-70')
  return disabled ? <div className={cls}>{content}</div> : <Link to={to} className={cls}>{content}</Link>
}

export function AddPage() {
  return (
    <>
      <PageHeader title="Rezept hinzufügen" subtitle="Wie möchtest du dein Rezept erfassen?" />
      <div className="mx-auto max-w-2xl space-y-4 px-5">
        <DemoNote />
        <Option to="/add/photo" icon={<Camera size={28} />} title="Foto oder Screenshot" text="Instagram, Kochbuchseite oder handgeschriebene Karte – auch mehrere Bilder." />
        <Option to="/add/dictate" icon={<Mic size={28} />} title="Erzählen" text="Sprich einfach drauflos – die KI macht ein sauberes Rezept daraus." />
        <Option to="/recipe/new" icon={<PenLine size={28} />} title="Selbst eintippen" text="Titel, Zutaten und Schritte von Hand eintragen." />
      </div>
    </>
  )
}
