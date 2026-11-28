import { useEffect, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import type { Category } from '@/domain/types'
import { Button, Chip } from './ui'

/** Zeigt beim Speichern die von der KI vorgeschlagenen Kategorien zur Auswahl */
export function CategorySuggestSheet({
  open,
  loading,
  categories,
  suggested,
  onDone,
}: {
  open: boolean
  loading: boolean
  categories: Category[]
  suggested: string[]
  onDone: (ids: string[]) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [picked, setPicked] = useState<string[]>([])
  useEffect(() => setPicked(suggested), [suggested])
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  const shown = categories.filter((c) => suggested.includes(c.id))
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onDone([])
      }}
      className="m-0 mt-auto w-full max-w-none bg-transparent p-0 backdrop:bg-[rgb(30_20_12/0.45)] sm:m-auto sm:max-w-md"
    >
      <div className="pb-safe rounded-t-[1.75rem] bg-surface p-6 text-ink shadow-lift sm:rounded-[1.75rem]">
        <h2 className="mb-1 flex items-center gap-2 text-2xl font-semibold">
          <Sparkles size={22} className="text-ai" /> Kategorien
        </h2>
        {loading ? (
          <p className="py-6 text-ink-soft">Die KI sucht passende Kategorien…</p>
        ) : shown.length ? (
          <>
            <p className="mb-4 text-ink-soft">Die KI schlägt vor:</p>
            <div className="mb-6 flex flex-wrap gap-2">
              {shown.map((c) => (
                <Chip key={c.id} active={picked.includes(c.id)} onClick={() => setPicked((p) => (p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id]))}>
                  {c.name}
                </Chip>
              ))}
            </div>
          </>
        ) : (
          <p className="py-6 text-ink-soft">Keine passenden Kategorien gefunden.</p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => onDone([])}>
            Ohne speichern
          </Button>
          <Button onClick={() => onDone(picked)} disabled={loading}>
            {picked.length ? 'Übernehmen & speichern' : 'Speichern'}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
