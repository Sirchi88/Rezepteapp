import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ImageOff, KeyRound, Lightbulb, RefreshCw } from 'lucide-react'
import type { Ingredient, Recipe, Step } from '@/domain/types'
import { formatIngredientAmount } from '@/lib/quantity'
import { enqueueIllustration, ensureIllustrations, useIllustrationStates, type IllustrationState } from '@/lib/illustrations'
import { useImageUrl } from './CoverArt'
import { IngredientList, StepText } from './RecipeContentView'
import { TimerButton } from './Timers'
import { AiBadge, Card, SectionTitle, cx } from './ui'

function Illustration({ step, state, onRegenerate, hasKey }: { step: Step; state?: IllustrationState; onRegenerate: () => void; hasKey: boolean }) {
  const url = useImageUrl(step.illustration?.imageId)
  const busy = state?.status === 'queued' || state?.status === 'running'

  return (
    <div className="relative aspect-[3/2] w-full overflow-hidden bg-surface-2">
      {url && <img src={url} alt={step.focus ?? ''} className={cx('size-full object-cover transition', busy && 'opacity-50 blur-[2px]')} />}
      {!url && busy && (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-surface-2 via-accent-soft to-surface-2 motion-reduce:animate-none" />
      )}
      {(busy || (!url && state?.status !== 'error')) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center text-sm text-ink-soft">
          {busy ? (
            <span className="rounded-full bg-surface/85 px-3 py-1.5 font-medium">{state?.status === 'running' ? 'Wird gezeichnet…' : 'In der Warteschlange…'}</span>
          ) : !hasKey ? (
            <Link to="/settings" className="flex items-center gap-1.5 rounded-full bg-surface/85 px-3 py-1.5 font-medium">
              <KeyRound size={15} /> Für Illustrationen Bild-Key hinterlegen
            </Link>
          ) : null}
        </div>
      )}
      {state?.status === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
          <ImageOff className="text-ink-faint" />
          <p className="text-sm text-ink-soft">{state.message}</p>
        </div>
      )}
      {hasKey && !busy && (url || state?.status === 'error') && (
        <button
          type="button"
          onClick={onRegenerate}
          aria-label="Illustration neu erzeugen"
          className="absolute right-2 bottom-2 flex min-h-10 items-center gap-1.5 rounded-full bg-surface/90 px-3 text-sm font-medium text-ink shadow-soft backdrop-blur"
        >
          <RefreshCw size={15} /> Neu
        </button>
      )}
    </div>
  )
}

/** Detailmodus: jeder Schritt als Karte mit Illustration */
export function DetailedRecipeView({ recipe, factor = 1, hasImageKey }: { recipe: Recipe; factor?: number; hasImageKey: boolean }) {
  const states = useIllustrationStates()
  const byId = new Map(recipe.ingredients.map((i) => [i.id, i]))

  // Bilder erst beim ersten Öffnen des Detailmodus erzeugen (dann lokal gecacht)
  useEffect(() => {
    if (hasImageKey) ensureIllustrations(recipe)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipe.id, hasImageKey, recipe.steps.length])

  return (
    <div className="space-y-10">
      <section>
        <SectionTitle>Zutaten</SectionTitle>
        <IngredientList ingredients={recipe.ingredients} factor={factor} />
      </section>
      <section>
        <SectionTitle>Zubereitung</SectionTitle>
        <ol className="space-y-6">
          {recipe.steps.map((s, idx) => {
            const used = s.ingredientIds.map((id) => byId.get(id)).filter(Boolean) as Ingredient[]
            return (
              <li key={s.id}>
                <Card className="overflow-hidden">
                  <Illustration step={s} state={states.get(s.id)} hasKey={hasImageKey} onRegenerate={() => enqueueIllustration(recipe.id, s.id)} />
                  <div className="p-5">
                    <div className="mb-3 flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-full bg-accent font-serif text-xl font-semibold text-accent-ink">{idx + 1}</span>
                      <span className="text-sm font-medium text-ink-faint">
                        Schritt {idx + 1} von {recipe.steps.length}
                      </span>
                      {s.origin === 'ai' && <AiBadge />}
                    </div>
                    <p className="text-[1.125rem] leading-relaxed">
                      <StepText text={s.text} aiAdditions={s.aiAdditions} />
                    </p>
                    {used.length > 0 && (
                      <ul className="mt-4 grid grid-cols-1 gap-1.5 rounded-2xl bg-bg p-3 sm:grid-cols-2">
                        {used.map((i) => (
                          <li key={i.id} className="flex gap-2">
                            <span className="min-w-16 text-right font-semibold tabular-nums">{formatIngredientAmount(i, factor)}</span>
                            <span>{i.name}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {s.focus && (
                      <p className="mt-4 flex gap-2 text-ink-soft">
                        <Lightbulb size={18} className="mt-0.5 shrink-0 text-ai" />
                        <span>
                          <span className="font-semibold text-ink">Worauf es ankommt: </span>
                          {s.focus}
                        </span>
                      </p>
                    )}
                    {s.timers.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {s.timers.map((t) => (
                          <TimerButton key={t.id} timer={t} recipeId={recipe.id} recipeTitle={recipe.title} stepIndex={idx} />
                        ))}
                      </div>
                    )}
                  </div>
                </Card>
              </li>
            )
          })}
        </ol>
      </section>
      {recipe.notes?.trim() && (
        <section>
          <SectionTitle>Notizen</SectionTitle>
          <p className="rounded-[var(--radius-card)] bg-surface-2 p-5 leading-relaxed whitespace-pre-line">{recipe.notes}</p>
        </section>
      )}
    </div>
  )
}
