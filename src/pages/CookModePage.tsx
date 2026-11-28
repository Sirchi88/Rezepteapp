import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChefHat, ChevronLeft, ChevronRight, Lightbulb, Maximize, Minimize, Sun, X } from 'lucide-react'
import { repos } from '@/data'
import { useRecipe } from '@/hooks/data'
import { useWakeLock } from '@/hooks/useWakeLock'
import type { Ingredient } from '@/domain/types'
import { formatIngredientAmount } from '@/lib/quantity'
import { StepText } from '@/components/RecipeContentView'
import { TimerButton } from '@/components/Timers'
import { useImageUrl } from '@/components/CoverArt'
import { Button, IconButton, cx } from '@/components/ui'

/** Vollbild-Kochmodus: ein Schritt pro Seite, große Schrift, Wischen/Tippen */
export function CookModePage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const recipe = useRecipe(id)
  const factor = Number(params.get('f')) > 0 ? Number(params.get('f')) : 1
  const [page, setPage] = useState(0) // 0 = Zutaten, 1..n = Schritte, n+1 = Fertig
  const [isFs, setIsFs] = useState(false)
  const { locked, supported } = useWakeLock(true)
  const touch = useRef<{ x: number; y: number } | null>(null)

  const total = recipe ? recipe.steps.length + 2 : 0
  const go = useCallback((d: number) => setPage((p) => Math.max(0, Math.min(total - 1, p + d))), [total])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') go(1)
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'Escape' && !document.fullscreenElement) navigate(-1)
    }
    const onFs = () => setIsFs(!!document.fullscreenElement)
    window.addEventListener('keydown', onKey)
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onFs)
    }
  }, [go, navigate])

  // Vollbild beim Verlassen beenden
  useEffect(() => () => void (document.fullscreenElement && document.exitFullscreen().catch(() => {})), [])

  const toggleFs = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      /* iOS Safari kennt kein Fullscreen für Seiten – als PWA ohnehin randlos */
    }
  }

  if (!recipe) return <div className="p-8 text-ink-soft">Lädt…</div>
  const byId = new Map(recipe.ingredients.map((i) => [i.id, i]))
  const stepIdx = page - 1
  const step = recipe.steps[stepIdx]

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col bg-bg select-none"
      onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        if (!touch.current) return
        const dx = e.changedTouches[0].clientX - touch.current.x
        const dy = e.changedTouches[0].clientY - touch.current.y
        touch.current = null
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1)
      }}
    >
      {/* Kopf */}
      <header className="pt-safe flex items-center gap-2 px-3 pt-2">
        <IconButton label="Kochmodus beenden" onClick={() => navigate(-1)}>
          <X size={24} />
        </IconButton>
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-lg font-semibold">{recipe.title}</p>
          <div className="mt-1 flex gap-1" aria-hidden>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={cx('h-1.5 flex-1 rounded-full transition', i <= page ? 'bg-accent' : 'bg-line')} />
            ))}
          </div>
        </div>
        {supported && (
          <span title={locked ? 'Bildschirm bleibt an' : 'Bildschirm kann ausgehen'} className={cx('flex size-10 items-center justify-center', locked ? 'text-ai' : 'text-ink-faint')}>
            <Sun size={20} />
          </span>
        )}
        {document.fullscreenEnabled && (
          <IconButton label={isFs ? 'Vollbild verlassen' : 'Vollbild'} onClick={toggleFs}>
            {isFs ? <Minimize size={22} /> : <Maximize size={22} />}
          </IconButton>
        )}
      </header>

      {/* Inhalt */}
      <main className="flex-1 overflow-y-auto px-6 pt-6 pb-4" aria-live="polite">
        <div className="mx-auto max-w-3xl">
          {page === 0 && (
            <>
              <p className="mb-2 text-lg font-medium text-accent">Alles bereit?</p>
              <h1 className="mb-6 text-4xl font-semibold">Zutaten</h1>
              <ul className="space-y-1 text-[1.45rem] leading-snug">
                {recipe.ingredients.map((i) => (
                  <CheckIngredient key={i.id} ing={i} factor={factor} />
                ))}
              </ul>
            </>
          )}
          {step && (
            <>
              <p className="mb-3 text-lg font-medium text-accent">
                Schritt {stepIdx + 1} von {recipe.steps.length}
              </p>
              <StepIllustration imageId={step.illustration?.imageId} />
              <p className="text-[1.75rem] leading-[1.45] font-medium sm:text-[2rem]">
                <StepText text={step.text} aiAdditions={step.aiAdditions} />
              </p>
              {step.ingredientIds.length > 0 && (
                <ul className="mt-6 flex flex-wrap gap-2">
                  {step.ingredientIds
                    .map((iid) => byId.get(iid))
                    .filter((i): i is Ingredient => !!i)
                    .map((i) => (
                      <li key={i.id} className="rounded-2xl bg-surface px-4 py-2 text-xl shadow-soft">
                        <span className="font-semibold">{formatIngredientAmount(i, factor)}</span> {i.name}
                      </li>
                    ))}
                </ul>
              )}
              {step.focus && (
                <p className="mt-6 flex gap-2 text-xl text-ink-soft">
                  <Lightbulb className="mt-1 shrink-0 text-ai" /> {step.focus}
                </p>
              )}
              {step.timers.length > 0 && (
                <div className="mt-8 flex flex-wrap gap-3">
                  {step.timers.map((t) => (
                    <TimerButton key={t.id} timer={t} recipeId={recipe.id} recipeTitle={recipe.title} stepIndex={stepIdx} size="lg" />
                  ))}
                </div>
              )}
            </>
          )}
          {page === total - 1 && (
            <div className="flex flex-col items-center pt-10 text-center">
              <span className="mb-6 flex size-24 items-center justify-center rounded-full bg-accent-soft text-accent">
                <ChefHat size={44} />
              </span>
              <h1 className="mb-3 text-4xl font-semibold">Guten Appetit!</h1>
              <p className="mb-8 text-xl text-ink-soft">Fertig gekocht.</p>
              <Button
                className="min-h-14 px-8 text-lg"
                onClick={async () => {
                  await repos.recipes.update(recipe.id, { lastCookedAt: new Date().toISOString(), cookCount: recipe.cookCount + 1 })
                  navigate(`/recipe/${recipe.id}`, { replace: true })
                }}
              >
                Als gekocht merken
              </Button>
            </div>
          )}
        </div>
      </main>

      {/* Navigation: große Flächen links/rechts */}
      <footer className="pb-safe grid grid-cols-2 gap-3 px-4 pt-2 pb-4">
        <button
          onClick={() => go(-1)}
          disabled={page === 0}
          className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-surface text-lg font-semibold shadow-soft transition active:scale-[0.98] disabled:opacity-30"
        >
          <ChevronLeft size={26} /> Zurück
        </button>
        <button
          onClick={() => go(1)}
          disabled={page === total - 1}
          className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-semibold text-primary-ink shadow-soft transition active:scale-[0.98] disabled:opacity-30"
        >
          {page === 0 ? 'Los geht’s' : page === total - 2 ? 'Fertig' : 'Weiter'} <ChevronRight size={26} />
        </button>
      </footer>
    </div>
  )
}

function CheckIngredient({ ing, factor }: { ing: Ingredient; factor: number }) {
  const [done, setDone] = useState(false)
  return (
    <li>
      <button onClick={() => setDone((d) => !d)} className={cx('flex w-full items-baseline gap-4 rounded-xl py-2 text-left transition', done && 'text-ink-faint line-through')}>
        <span className="w-32 shrink-0 text-right font-semibold tabular-nums">{formatIngredientAmount(ing, factor)}</span>
        <span>{ing.name}</span>
      </button>
    </li>
  )
}

function StepIllustration({ imageId }: { imageId?: string }) {
  const url = useImageUrl(imageId)
  if (!url) return null
  return <img src={url} alt="" className="mb-6 aspect-[3/2] max-h-[34vh] w-full rounded-[var(--radius-card)] object-cover shadow-soft" />
}
