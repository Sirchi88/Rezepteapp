import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { Button } from './ui'

const MESSAGES = ['Lese das Rezept…', 'Sortiere die Zutaten…', 'Gliedere die Schritte…', 'Ergänze fehlende Angaben…', 'Suche passende Tipps…', 'Fast fertig…']

/** Warme Ladeanzeige, während die KI arbeitet */
export function AiWorking({ onCancel, title = 'Die KI kocht mit' }: { onCancel?: () => void; title?: string }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((x) => Math.min(x + 1, MESSAGES.length - 1)), 4000)
    return () => clearInterval(t)
  }, [])
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center px-6 py-14 text-center">
      <div className="relative mb-6 flex size-24 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-accent-soft opacity-60 motion-reduce:animate-none" />
        <span className="relative flex size-20 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Sparkles size={34} />
        </span>
      </div>
      <h2 className="mb-1 text-2xl font-semibold">{title}</h2>
      <p className="mb-8 text-ink-soft">{MESSAGES[i]}</p>
      {onCancel && (
        <Button variant="ghost" onClick={onCancel}>
          Abbrechen
        </Button>
      )}
    </div>
  )
}

export function ErrorNote({ message, action }: { message: string; action?: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-2xl border-[1.5px] border-danger/40 bg-surface p-4 text-danger">
      <p>{message}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
