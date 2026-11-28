import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Check, Palette, Sparkles, Undo2, X } from 'lucide-react'
import { repos } from '@/data'
import { finalizeRecipe, newRecipe } from '@/domain/recipe'
import type { Recipe } from '@/domain/types'
import { AiError, enhanceRecipe, suggestCategories } from '@/ai'
import { aiToRecipe, contentOf } from '@/ai/mapping'
import { useCategories, useSettings } from '@/hooks/data'
import { RecipeEditor } from '@/components/RecipeEditor'
import { AiWorking, ErrorNote } from '@/components/AiWorking'
import { CategorySuggestSheet } from '@/components/CategorySuggestSheet'
import { TipCards } from '@/components/TipCards'
import { generateCoverIllustration } from '@/lib/illustrations'
import { Button, IconButton } from '@/components/ui'

export function RecipeEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const settings = useSettings()
  const categories = useCategories() ?? []
  const [draft, setDraft] = useState<Recipe | null>(null)
  const [beforeAi, setBeforeAi] = useState<Recipe | null>(null)
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [aiBusy, setAiBusy] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [suggest, setSuggest] = useState<{ open: boolean; loading: boolean; ids: string[] }>({ open: false, loading: false, ids: [] })
  const abort = useRef<AbortController | null>(null)
  const [coverBusy, setCoverBusy] = useState(false)

  const makeCover = async () => {
    if (!draft) return
    setAiError(null)
    setCoverBusy(true)
    try {
      const imageId = await generateCoverIllustration(draft)
      setDraft((d) => (d ? { ...d, coverImageId: imageId, coverSource: 'ai' } : d))
    } catch (e) {
      setAiError(e instanceof Error ? e.message : String(e))
    } finally {
      setCoverBusy(false)
    }
  }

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

  const persist = async (r: Recipe) => {
    setSaving(true)
    const saved = await repos.recipes.save(finalizeRecipe(r))
    navigate(`/recipe/${saved.id}`, { replace: true })
  }

  const save = async () => {
    if (!draft) return
    if (!draft.title.trim()) {
      setShowErrors(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    // Ohne Kategorien: KI um Vorschläge bitten (wenn ein Key da ist)
    if (!draft.categoryIds.length && settings.claudeApiKey && categories.length) {
      setSuggest({ open: true, loading: true, ids: [] })
      try {
        const ids = await suggestCategories(draft, { settings, categories })
        setSuggest({ open: true, loading: false, ids })
      } catch {
        setSuggest({ open: false, loading: false, ids: [] })
        await persist(draft)
      }
      return
    }
    await persist(draft)
  }

  const enhance = async () => {
    if (!draft) return
    setAiError(null)
    setAiBusy(true)
    abort.current = new AbortController()
    try {
      const ai = await enhanceRecipe(draft, { settings, categories, signal: abort.current.signal })
      const source = { ...draft.source, originalRecipe: draft.source.originalRecipe ?? contentOf(draft) }
      const next = aiToRecipe(ai, { base: draft, source, categories, model: settings.claudeModel })
      setBeforeAi(draft)
      setDraft(next)
      window.scrollTo({ top: 0 })
    } catch (e) {
      setAiError(e instanceof AiError ? e.message : String(e))
    } finally {
      setAiBusy(false)
    }
  }

  const close = () => (id ? navigate(`/recipe/${id}`) : navigate(-1))
  const canEnhance = !!draft && !!settings.claudeApiKey && draft.title.trim() && (draft.ingredients.some((i) => i.name.trim()) || draft.steps.some((s) => s.text.trim()))

  return (
    <div className="min-h-dvh">
      <header className="pt-safe sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-3 py-2">
          <IconButton label="Abbrechen" onClick={close}>
            <X size={22} />
          </IconButton>
          <h1 className="flex-1 truncate text-lg font-semibold">{id ? 'Rezept bearbeiten' : 'Neues Rezept'}</h1>
          <Button onClick={save} disabled={!draft || saving || aiBusy} icon={<Check size={20} />}>
            Speichern
          </Button>
        </div>
      </header>
      {aiBusy ? (
        <AiWorking title="Die KI überarbeitet" onCancel={() => abort.current?.abort()} />
      ) : (
        <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5 pb-16">
          {beforeAi ? (
            <div className="flex items-center gap-3 rounded-[var(--radius-card)] bg-ai-soft p-4">
              <p className="flex-1 leading-relaxed">
                Überarbeitet. Ergänzungen sind <span className="ai-mark">markiert</span>, das Original bleibt gespeichert.
              </p>
              <Button
                variant="secondary"
                icon={<Undo2 size={18} />}
                onClick={() => {
                  setDraft(beforeAi)
                  setBeforeAi(null)
                }}
              >
                Rückgängig
              </Button>
            </div>
          ) : (
            settings.claudeApiKey && (
              <button
                onClick={enhance}
                disabled={!canEnhance}
                className="flex w-full items-center gap-3 rounded-[var(--radius-card)] border-[1.5px] border-dashed border-ai/60 bg-surface p-4 text-left transition hover:bg-ai-soft disabled:opacity-50"
              >
                <Sparkles className="shrink-0 text-ai" />
                <span>
                  <span className="block font-semibold">Mit KI überarbeiten</span>
                  <span className="block text-sm text-ink-soft">Strukturieren, glätten, Fehlendes ergänzen – du prüfst danach alles.</span>
                </span>
              </button>
            )
          )}
          {aiError && <ErrorNote message={aiError} />}
          {beforeAi && settings.tipsEnabled && draft && (
            <TipCards title="Vorgeschlagene Tipps" tips={draft.tips} onDismiss={(tid) => setDraft({ ...draft, tips: draft.tips.filter((t) => t.id !== tid) })} />
          )}
          {draft ? (
            <RecipeEditor
              value={draft}
              onChange={setDraft}
              showErrors={showErrors}
              coverExtra={
                settings.imageApiKey ? (
                  <Button variant="secondary" icon={<Palette size={19} />} onClick={makeCover} disabled={coverBusy || !draft.title.trim()}>
                    {coverBusy ? 'Wird gezeichnet…' : 'KI-Illustration'}
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <p className="text-ink-soft">Lädt…</p>
          )}
        </div>
      )}
      <CategorySuggestSheet
        open={suggest.open}
        loading={suggest.loading}
        categories={categories}
        suggested={suggest.ids}
        onDone={async (ids) => {
          setSuggest({ open: false, loading: false, ids: [] })
          if (draft) await persist({ ...draft, categoryIds: ids, ai: { ...(draft.ai ?? { enhanced: false }), suggestedCategoryIds: suggest.ids } })
        }}
      />
    </div>
  )
}
