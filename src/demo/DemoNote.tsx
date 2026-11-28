import { Info } from 'lucide-react'

/** Hinweis nur in der Demo-Vorschau: dort sind Aufrufe an externe KI-Dienste gesperrt */
export function DemoNote() {
  if (!import.meta.env.VITE_DEMO) return null
  return (
    <p className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3 text-sm text-ink-soft">
      <Info size={17} className="mt-0.5 shrink-0 text-accent" />
      <span>
        Vorschau: Rezepte, Suche, Kochmodus, Timer und Einkaufsliste funktionieren hier voll (Daten nur in diesem Browser). KI-Funktionen brauchen die
        installierte App mit eigenem API-Key.
      </span>
    </p>
  )
}
