import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import { repos } from '@/data'
import { finalizeRecipe, newRecipe } from '@/domain/recipe'
import type { Recipe } from '@/domain/types'
import { RecipeEditor } from '@/components/RecipeEditor'
import { Button, IconButton } from '@/components/ui'

export function RecipeEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [draft, setDraft] = useState<Recipe | null>(null)
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (id) {
        const r = await repos.recipes.get(id)
        if (!cancelled) setDraft(r ?? null)
      } else {
        const s = await repos.settings.get()
        if (!cancelled) setDraft(newRecipe(s.defaultServings))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id])

  const save = async () => {
    if (!draft) return
    if (!draft.title.trim()) {
      setShowErrors(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setSaving(true)
    const saved = await repos.recipes.save(finalizeRecipe(draft))
    navigate(`/recipe/${saved.id}`, { replace: true })
  }

  const close = () => (id ? navigate(`/recipe/${id}`) : navigate(-1))

  return (
    <div className="min-h-dvh">
      <header className="pt-safe sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-3 py-2">
          <IconButton label="Abbrechen" onClick={close}>
            <X size={22} />
          </IconButton>
          <h1 className="flex-1 truncate text-lg font-semibold">{id ? 'Rezept bearbeiten' : 'Neues Rezept'}</h1>
          <Button onClick={save} disabled={!draft || saving} icon={<Check size={20} />}>
            Speichern
          </Button>
        </div>
      </header>
      <div className="mx-auto max-w-2xl px-4 pt-5 pb-16">
        {draft ? <RecipeEditor value={draft} onChange={setDraft} showErrors={showErrors} /> : <p className="text-ink-soft">Lädt…</p>}
      </div>
    </div>
  )
}
