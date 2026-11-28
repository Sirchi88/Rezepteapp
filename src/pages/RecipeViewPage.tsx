import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ChefHat, Clock, CookingPot, Pencil, RotateCcw, ShoppingBasket, Trash2 } from 'lucide-react'
import { repos } from '@/data'
import { useCategories, useRecipe, useSettings } from '@/hooks/data'
import { FavoriteButton, StarRating, formatRelativeDate } from '@/components/RecipeMeta'
import { totalTime } from '@/domain/recipe'
import type { ViewMode } from '@/domain/types'
import { formatMinutes } from '@/lib/timers'
import { CoverArt } from '@/components/CoverArt'
import { SimpleRecipeView } from '@/components/RecipeContentView'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { TipCards } from '@/components/TipCards'
import { OriginalSource } from '@/components/OriginalSource'
import { DetailedRecipeView } from '@/components/DetailedRecipeView'
import { useWakeLock } from '@/hooks/useWakeLock'
import { Button, Stepper } from '@/components/ui'
import { AddToShoppingSheet } from '@/components/AddToShoppingSheet'
import { EmptyState, IconButton, cx } from '@/components/ui'

export function RecipeViewPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const recipe = useRecipe(id)
  const settings = useSettings()
  const categories = useCategories() ?? []
  const [mode, setMode] = useState<ViewMode | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [servingsState, setServings] = useState<{ id: string; n: number } | null>(null)
  const [shopOpen, setShopOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const viewMode = mode ?? settings.defaultViewMode
  // Bildschirm bleibt an, solange ein Rezept offen ist
  useWakeLock(!!recipe)

  if (recipe === undefined) {
    return <div className="p-8 text-ink-soft">Lädt…</div>
  }
  if (!recipe) {
    return (
      <EmptyState icon={<span className="text-3xl">?</span>} title="Rezept nicht gefunden">
        Vielleicht wurde es gelöscht.
      </EmptyState>
    )
  }

  const total = totalTime(recipe)
  // Portionsrechner: Mengen skalieren live
  const servings = servingsState?.id === recipe.id ? servingsState.n : recipe.servings
  const factor = servings / recipe.servings
  const aiField = (f: string) => recipe.ai?.aiFields?.includes(f) ?? false

  return (
    <article className="mx-auto max-w-2xl">
      <div className="relative">
        <CoverArt imageId={recipe.coverImageId} title={recipe.title} className="aspect-[4/3] w-full sm:rounded-b-[2rem]" />
        <div className="pt-safe absolute inset-x-0 top-0 flex items-center justify-between p-3">
          <IconButton label="Zurück" onClick={() => navigate(-1)} className="bg-surface/85 text-ink shadow-soft backdrop-blur">
            <ArrowLeft size={22} />
          </IconButton>
          <div className="flex gap-2">
            <FavoriteButton
              active={recipe.favorite}
              onToggle={() => repos.recipes.update(recipe.id, { favorite: !recipe.favorite })}
              className="bg-surface/85 shadow-soft backdrop-blur"
            />
            <IconButton label="Bearbeiten" onClick={() => navigate(`/recipe/${recipe.id}/edit`)} className="bg-surface/85 text-ink shadow-soft backdrop-blur">
              <Pencil size={20} />
            </IconButton>
            <IconButton label="Löschen" onClick={() => setConfirmDelete(true)} className="bg-surface/85 text-ink shadow-soft backdrop-blur">
              <Trash2 size={20} />
            </IconButton>
          </div>
        </div>
      </div>

      <div className="relative -mt-8 rounded-t-[2rem] bg-bg px-5 pt-7 pb-10">
        {recipe.categoryIds.length > 0 && (
          <p className="eyebrow mb-2">
            —{' '}
            {categories
              .filter((c) => recipe.categoryIds.includes(c.id))
              .map((c) => c.name)
              .join(' · ')}
          </p>
        )}
        <h1 className="text-[2.2rem] leading-[0.98]">{recipe.title}</h1>
        {recipe.description && <p className="serif-italic mt-3 text-[1.3rem] leading-snug text-ink-soft">{recipe.description}</p>}

        <div className="mt-5 flex flex-wrap gap-2 text-sm">
          {total > 0 && (
            <span className="inline-flex flex-col items-center justify-center rounded-xl bg-ink px-3.5 py-1.5 text-bg">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Clock size={14} /> {formatMinutes(total)}
              </span>
              <span className="text-[0.65rem] font-semibold tracking-[0.12em] uppercase opacity-75">gesamt</span>
            </span>
          )}
          {recipe.prepTimeMin ? <MetaPill label="Vorbereitung" value={formatMinutes(recipe.prepTimeMin)} ai={aiField('prepTimeMin')} /> : null}
          {recipe.cookTimeMin ? <MetaPill label="Garen" value={formatMinutes(recipe.cookTimeMin)} ai={aiField('cookTimeMin')} /> : null}
          {recipe.restTimeMin ? <MetaPill label="Ruhen" value={formatMinutes(recipe.restTimeMin)} ai={aiField('restTimeMin')} /> : null}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Stepper label="Portionen" value={servings} onChange={(n) => setServings({ id: recipe.id, n })} suffix={recipe.servingsUnit || 'Portionen'} />
          {servings !== recipe.servings && (
            <button onClick={() => setServings(null)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-ink-soft hover:text-ink">
              <RotateCcw size={15} /> Original: {recipe.servings}
            </button>
          )}
        </div>


        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[var(--radius-card)] bg-surface px-3 py-2 shadow-soft">
          <StarRating value={recipe.rating} onChange={(rating) => repos.recipes.update(recipe.id, { rating })} />
          <div className="flex items-center gap-3 pr-1">
            <span className="text-sm text-ink-soft">
              {recipe.lastCookedAt ? `Gekocht ${formatRelativeDate(recipe.lastCookedAt)}` : 'Noch nie gekocht'}
              {recipe.cookCount > 1 && ` · ${recipe.cookCount}×`}
            </span>
            <button
              onClick={() => repos.recipes.update(recipe.id, { lastCookedAt: new Date().toISOString(), cookCount: recipe.cookCount + 1 })}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border-[1.5px] border-line px-3 text-sm font-medium hover:bg-surface-2"
            >
              <ChefHat size={16} /> Heute gekocht
            </button>
          </div>
        </div>

        <div role="tablist" aria-label="Ansicht" className="mt-7 mb-8 grid grid-cols-2 rounded-full bg-surface-2 p-1">
          {(
            [
              ['simple', 'Einfach'],
              ['detailed', 'Detailliert'],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              role="tab"
              aria-selected={viewMode === m}
              onClick={() => setMode(m)}
              className={cx(
                'min-h-11 rounded-full text-sm font-semibold transition',
                viewMode === m ? 'bg-surface text-ink shadow-soft' : 'text-ink-soft',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mb-8 grid grid-cols-[1fr_auto] gap-2">
          <Button className="min-h-14 text-lg" icon={<CookingPot size={22} />} onClick={() => navigate(`/recipe/${recipe.id}/cook${factor !== 1 ? `?f=${factor}` : ''}`)}>
            Kochmodus starten
          </Button>
          <Button variant="secondary" className="min-h-14 px-4" aria-label="Auf die Einkaufsliste" title="Auf die Einkaufsliste" onClick={() => setShopOpen(true)}>
            <ShoppingBasket size={22} />
          </Button>
        </div>

        {settings.tipsEnabled && recipe.tips.some((t) => !t.dismissed) && (
          <div className="mb-8">
            <TipCards
              tips={recipe.tips}
              onDismiss={(tid) => repos.recipes.update(recipe.id, { tips: recipe.tips.map((t) => (t.id === tid ? { ...t, dismissed: true } : t)) })}
            />
          </div>
        )}

        {viewMode === 'simple' ? (
          <SimpleRecipeView recipe={recipe} factor={factor} />
        ) : (
          <DetailedRecipeView recipe={recipe} factor={factor} hasImageKey={!!settings.imageApiKey} />
        )}
      </div>

      <div className="px-5 pb-10">
        <OriginalSource recipe={recipe} />
      </div>

      <AddToShoppingSheet
        open={shopOpen}
        recipe={recipe}
        servings={servings}
        onClose={(n) => {
          setShopOpen(false)
          if (n) {
            setToast(`${n} ${n === 1 ? 'Zutat' : 'Zutaten'} auf der Einkaufsliste`)
            setTimeout(() => setToast(null), 2500)
          }
        }}
      />
      {toast && (
        <div role="status" className="fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4">
          <button onClick={() => navigate('/shopping')} className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-bg shadow-lift">
            {toast} · Ansehen
          </button>
        </div>
      )}

      <ConfirmSheet
        open={confirmDelete}
        title="Rezept löschen?"
        message={`„${recipe.title}“ wird aus deiner Sammlung entfernt.`}
        confirmLabel="Löschen"
        danger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await repos.recipes.remove(recipe.id)
          navigate('/', { replace: true })
        }}
      />
    </article>
  )
}

function MetaPill({ label, value, ai }: { label: string; value: string; ai?: boolean }) {
  return (
    <span className="inline-flex flex-col items-center justify-center rounded-xl bg-surface-2 px-3.5 py-1.5">
      <span className={cx('font-semibold text-ink', ai && 'ai-mark')} title={ai ? 'Von der KI ergänzt' : undefined}>
        {value}
      </span>
      <span className="text-[0.65rem] font-semibold tracking-[0.12em] text-ink-soft uppercase">{label}</span>
    </span>
  )
}
