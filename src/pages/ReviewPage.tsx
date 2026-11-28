import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import { repos } from '@/data'
import { finalizeRecipe } from '@/domain/recipe'
import type { Recipe } from '@/domain/types'
import { clearReviewDraft, getReviewDraft, setReviewDraft } from '@/lib/draft'
import { useSettings } from '@/hooks/data'
import { RecipeEditor } from '@/components/RecipeEditor'
import { OriginalSource } from '@/components/OriginalSource'
import { TipCards } from '@/components/TipCards'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { Button, IconButton } from '@/components/ui'

/** Prüf-Screen nach KI-Import: alles bearbeitbar, Ergänzungen markiert */
export function ReviewPage() {
  const navigate = useNavigate()
  const settings = useSettings()
  const [draft, setDraftState] = useState<Recipe | null>(() => getReviewDraft())
  const [showErrors, setShowErrors] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  if (!draft) return <Navigate to="/add" replace />

  const setDraft = (r: Recipe) => {
    setDraftState(r)
    setReviewDraft(r)
  }

  const save = async () => {
    if (!draft.title.trim()) {
      setShowErrors(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const saved = await repos.recipes.save(finalizeRecipe(draft))
    clearReviewDraft()
    navigate(`/recipe/${saved.id}`, { replace: true })
  }

  const discard = async () => {
    for (const id of draft.source.originalImageIds ?? []) await repos.images.remove(id)
    clearReviewDraft()
    navigate('/add', { replace: true })
  }

  return (
    <div className="min-h-dvh">
      <header className="pt-safe sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-3 py-2">
          <IconButton label="Verwerfen" onClick={() => setConfirmDiscard(true)}>
            <X size={22} />
          </IconButton>
          <h1 className="flex-1 truncate text-lg font-semibold">Prüfen & speichern</h1>
          <Button onClick={save} icon={<Check size={20} />}>
            Speichern
          </Button>
        </div>
      </header>
      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5 pb-16">
        <div className="rounded-[var(--radius-card)] bg-ai-soft p-4 leading-relaxed">
          <p className="font-semibold">Schau kurz drüber, bevor du speicherst.</p>
          <p className="text-ink-soft">
            Was die KI ergänzt oder geschätzt hat, ist <span className="ai-mark">so markiert</span> bzw. mit <span className="text-ai">✦</span> gekennzeichnet. Sobald du ein Feld
            änderst, gilt es als deins.
          </p>
        </div>
        <OriginalSource recipe={draft} />
        {settings.tipsEnabled && (
          <TipCards
            tips={draft.tips}
            title="Vorgeschlagene Tipps"
            onDismiss={(id) => setDraft({ ...draft, tips: draft.tips.filter((t) => t.id !== id) })}
          />
        )}
        <RecipeEditor value={draft} onChange={setDraft} showErrors={showErrors} />
      </div>
      <ConfirmSheet
        open={confirmDiscard}
        title="Entwurf verwerfen?"
        message="Das erkannte Rezept wird nicht gespeichert."
        confirmLabel="Verwerfen"
        danger
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={discard}
      />
    </div>
  )
}
