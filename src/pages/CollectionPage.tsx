import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, BookOpen, Heart, Plus, Search, SearchX, ShoppingBasket, X } from 'lucide-react'
import { useCategories, useRecipes } from '@/hooks/data'
import { PageHeader } from '@/components/Layout'
import { RecipeCard } from '@/components/RecipeCard'
import { Chip, EmptyState, cx } from '@/components/ui'
import { searchRecipes } from '@/lib/search'
import type { Recipe } from '@/domain/types'

type Sort = 'new' | 'az' | 'cooked' | 'rating'
const SORTS: [Sort, string][] = [
  ['new', 'Neueste'],
  ['az', 'A–Z'],
  ['cooked', 'Zuletzt gekocht'],
  ['rating', 'Bewertung'],
]

function sortRecipes<T extends { recipe: Recipe }>(list: T[], sort: Sort): T[] {
  const by: Record<Sort, (a: Recipe, b: Recipe) => number> = {
    new: (a, b) => b.createdAt.localeCompare(a.createdAt),
    az: (a, b) => a.title.localeCompare(b.title, 'de'),
    cooked: (a, b) => (b.lastCookedAt ?? '').localeCompare(a.lastCookedAt ?? ''),
    rating: (a, b) => b.rating - a.rating || Number(b.favorite) - Number(a.favorite),
  }
  return [...list].sort((a, b) => by[sort](a.recipe, b.recipe))
}

export function CollectionPage() {
  const recipes = useRecipes()
  const categories = useCategories() ?? []
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const fav = params.get('fav') === '1'
  const cats = params.getAll('cat')
  const sort = (params.get('sort') as Sort) || 'new'

  const setParam = (mutate: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(params)
    mutate(next)
    setParams(next, { replace: true })
  }

  const results = useMemo(() => {
    if (!recipes) return []
    let list = recipes
    if (fav) list = list.filter((r) => r.favorite)
    if (cats.length) list = list.filter((r) => cats.every((c) => r.categoryIds.includes(c)))
    const hits = searchRecipes(list, q)
    return q.trim() ? hits : sortRecipes(hits, sort)
  }, [recipes, q, fav, cats.join(','), sort])

  // nur Kategorien anzeigen, die verwendet werden (plus aktive)
  const usedCats = categories.filter((c) => cats.includes(c.id) || recipes?.some((r) => r.categoryIds.includes(c.id)))
  const filtering = !!(q.trim() || fav || cats.length)

  if (recipes && recipes.length === 0) {
    return (
      <>
        <PageHeader eyebrow="Meine Küche" title="Meine Rezepte" />
        <EmptyState icon={<BookOpen size={34} />} title="Noch leer hier">
          <p className="mb-6">Leg dein erstes Rezept an – abtippen, fotografieren oder einfach erzählen.</p>
          <Link to="/add" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-5 text-[0.95rem] font-medium text-primary-ink shadow-soft">
            <Plus size={20} /> Rezept hinzufügen
          </Link>
        </EmptyState>
      </>
    )
  }

  return (
    <>
      <CollectionHero count={recipes?.length ?? 0} favorites={recipes?.filter((r) => r.favorite).length ?? 0} />
      <div className="sticky top-0 z-10 bg-bg/92 pt-safe backdrop-blur-md">
        <div className="mx-auto max-w-2xl px-5 pt-3 pb-3">
          <div className="relative">
            <Search size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-faint" />
            <input
              type="search"
              value={q}
              onChange={(e) => setParam((p) => (e.target.value ? p.set('q', e.target.value) : p.delete('q')))}
              placeholder="Suchen – z. B. „Was kann ich mit Zucchini machen?“"
              aria-label="Rezepte durchsuchen"
              className="field rounded-full pr-11 pl-12 shadow-soft [&::-webkit-search-cancel-button]:hidden"
            />
            {q && (
              <button
                aria-label="Suche leeren"
                onClick={() => setParam((p) => p.delete('q'))}
                className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-soft hover:bg-surface-2"
              >
                <X size={18} />
              </button>
            )}
          </div>
          <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
            <Chip active={fav} onClick={() => setParam((p) => (fav ? p.delete('fav') : p.set('fav', '1')))} className="shrink-0">
              <Heart size={15} className={fav ? 'fill-accent' : ''} /> Favoriten
            </Chip>
            {usedCats.map((c) => {
              const active = cats.includes(c.id)
              return (
                <Chip
                  key={c.id}
                  active={active}
                  className="shrink-0"
                  onClick={() =>
                    setParam((p) => {
                      const rest = cats.filter((x) => x !== c.id)
                      p.delete('cat')
                      for (const x of active ? rest : [...cats, c.id]) p.append('cat', x)
                    })
                  }
                >
                  {c.name}
                </Chip>
              )
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-5">
        <div className="mb-3 flex items-center justify-between gap-3 text-sm text-ink-soft">
          <span>
            {filtering ? `${results.length} ${results.length === 1 ? 'Treffer' : 'Treffer'}` : ''}
            {filtering && (
              <button className="ml-2 font-medium text-accent underline-offset-4 hover:underline" onClick={() => setParams({}, { replace: true })}>
                Zurücksetzen
              </button>
            )}
          </span>
          {!q.trim() && (
            <label className="flex items-center gap-2">
              <span className="sr-only">Sortierung</span>
              <select
                value={sort}
                onChange={(e) => setParam((p) => p.set('sort', e.target.value))}
                className={cx('min-h-10 rounded-full border-[1.5px] border-line bg-surface px-3 text-sm font-medium text-ink')}
              >
                {SORTS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {recipes && results.length === 0 && (
          <EmptyState icon={<SearchX size={32} />} title="Nichts gefunden">
            Versuch es mit einem anderen Begriff oder weniger Filtern.
          </EmptyState>
        )}
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
          {results.map((h) => (
            <RecipeCard key={h.recipe.id} recipe={h.recipe} matched={q.trim() ? h.matchedIngredients : undefined} />
          ))}
        </div>
      </div>
    </>
  )
}

/** Titelfläche im Röst-Stil: Versalien, kursive Serife, glühendes Wort */
function CollectionHero({ count, favorites }: { count: number; favorites: number }) {
  return (
    <div className="pt-safe mx-auto max-w-2xl px-4 pt-4">
      <section className="roast-panel relative overflow-hidden rounded-[1.25rem] px-5 pt-5 pb-6 sm:px-7 sm:pt-7">
        <p className="eyebrow mb-4 !text-panel-ink/80">
          {count} {count === 1 ? 'Rezept' : 'Rezepte'}
          {favorites ? ` · ${favorites} Lieblinge` : ''}
        </p>
        <h1 className="text-[3.1rem] leading-[0.92] sm:text-[4.4rem]">
          Gekocht <span className="serif-italic text-[0.62em] leading-none">mit</span> <span className="glow-word">Herz</span>
        </h1>
        <p className="serif-italic mt-3 text-[1.15rem] opacity-90">Fotografieren · erzählen · abtippen</p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link to="/add" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-panel-ink px-5 text-[0.95rem] font-semibold text-panel shadow-soft transition hover:opacity-90 active:scale-[0.98]">
            Neues Rezept <ArrowRight size={17} />
          </Link>
          <Link to="/shopping" className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] border-panel-ink/50 px-4 text-[0.95rem] font-medium transition hover:bg-white/10 active:scale-[0.98]">
            <ShoppingBasket size={17} /> Einkauf
          </Link>
        </div>
        <span aria-hidden className="eyebrow absolute top-1/2 right-3 hidden origin-center translate-x-1/2 -translate-y-1/2 rotate-90 !text-panel-ink/60 sm:block">
          Frisch gekocht
        </span>
      </section>
    </div>
  )
}
