import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { repos } from '@/data'
import type { Recipe, RecipeSource } from '@/domain/types'
import type { AiRecipe } from '@/ai/schema'
import { AiError } from '@/ai'
import { aiToRecipe } from '@/ai/mapping'
import { setReviewDraft } from '@/lib/draft'

/** Gemeinsamer Ablauf: KI aufrufen → Entwurf bauen → Prüf-Screen */
export function useAiImport() {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<AiError | null>(null)
  const abort = useRef<AbortController | null>(null)

  const run = async (
    call: (ctx: { settings: Awaited<ReturnType<typeof repos.settings.get>>; categories: Awaited<ReturnType<typeof repos.categories.list>>; signal: AbortSignal }) => Promise<AiRecipe>,
    source: RecipeSource,
  ): Promise<Recipe | null> => {
    setError(null)
    setBusy(true)
    abort.current = new AbortController()
    try {
      const [settings, categories] = await Promise.all([repos.settings.get(), repos.categories.list()])
      const ai = await call({ settings, categories, signal: abort.current.signal })
      const recipe = aiToRecipe(ai, {
        source: { ...source, ...(ai.originalText.trim() && !source.originalText ? { originalText: ai.originalText.trim() } : {}) },
        categories,
        model: settings.claudeModel,
      })
      if (ai.problem) recipe.notes = [recipe.notes, `Hinweis der KI: ${ai.problem}`].filter(Boolean).join('\n\n')
      setReviewDraft(recipe)
      navigate('/recipe/review')
      return recipe
    } catch (e) {
      setError(e instanceof AiError ? e : new AiError(String(e)))
      return null
    } finally {
      setBusy(false)
    }
  }

  return { run, busy, error, cancel: () => abort.current?.abort() }
}
