import { useMemo, useState } from 'react'
import { BookOpen, Check, Plus, ShoppingBasket, Trash2, X } from 'lucide-react'
import { repos } from '@/data'
import { useRecipes, useShopping } from '@/hooks/data'
import type { Recipe, ShoppingItem } from '@/domain/types'
import { displayAmount, mergeIntoList, parseLine } from '@/lib/shopping'
import { PageHeader } from '@/components/Layout'
import { Sheet } from '@/components/Sheet'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { addRecipeToShopping } from '@/components/AddToShoppingSheet'
import { CoverArt } from '@/components/CoverArt'
import { Button, EmptyState, IconButton, Stepper, cx } from '@/components/ui'

export function ShoppingPage() {
  const items = useShopping()
  const recipes = useRecipes() ?? []
  const [text, setText] = useState('')
  const [pickOpen, setPickOpen] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const recipeTitle = useMemo(() => new Map(recipes.map((r) => [r.id, r.title])), [recipes])

  const open = (items ?? []).filter((i) => !i.checked)
  const done = (items ?? []).filter((i) => i.checked)

  const addManual = async () => {
    const lines = text.split(/[\n,;]+/).map((l) => l.trim()).filter(Boolean)
    if (!lines.length) return
    const existing = await repos.shopping.list()
    await repos.shopping.saveMany(mergeIntoList(existing, lines.map(parseLine)))
    setText('')
  }

  return (
    <>
      <PageHeader
        title="Einkaufsliste"
        subtitle={items?.length ? `${open.length} offen${done.length ? ` · ${done.length} erledigt` : ''}` : undefined}
        action={
          <Button variant="secondary" icon={<BookOpen size={18} />} onClick={() => setPickOpen(true)} className="mb-1 px-4" disabled={!recipes.length}>
            Rezepte
          </Button>
        }
      />
      <div className="mx-auto max-w-2xl space-y-5 px-5 pb-8">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            addManual()
          }}
          className="flex gap-2"
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="z. B. „500 g Hackfleisch“ oder „Milch“"
            aria-label="Eintrag hinzufügen"
            className="field flex-1 rounded-full px-5 shadow-soft"
            enterKeyHint="done"
          />
          <IconButton label="Hinzufügen" type="submit" className="bg-primary text-primary-ink shadow-soft hover:bg-primary-hover hover:text-primary-ink" disabled={!text.trim()}>
            <Plus size={24} />
          </IconButton>
        </form>

        {items && items.length === 0 && (
          <EmptyState icon={<ShoppingBasket size={34} />} title="Alles eingekauft">
            Füge Zutaten aus deinen Rezepten hinzu oder tippe oben einen eigenen Eintrag ein.
          </EmptyState>
        )}

        {open.length > 0 && (
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] bg-surface shadow-soft">
            {open.map((i) => (
              <ItemRow key={i.id} item={i} recipeTitle={recipeTitle} />
            ))}
          </ul>
        )}

        {done.length > 0 && (
          <section>
            <div className="mb-2 flex items-center justify-between px-1">
              <h2 className="text-lg font-semibold text-ink-soft">Im Korb</h2>
              <button onClick={() => repos.shopping.clearChecked()} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink-soft hover:bg-surface-2">
                <Trash2 size={15} /> Entfernen
              </button>
            </div>
            <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] bg-surface/60">
              {done.map((i) => (
                <ItemRow key={i.id} item={i} recipeTitle={recipeTitle} />
              ))}
            </ul>
          </section>
        )}

        {!!items?.length && (
          <button onClick={() => setConfirmClear(true)} className="mx-auto block min-h-10 px-3 text-sm text-ink-faint underline-offset-4 hover:underline">
            Ganze Liste leeren
          </button>
        )}
      </div>

      <RecipePicker open={pickOpen} onClose={() => setPickOpen(false)} recipes={recipes} />
      <ConfirmSheet
        open={confirmClear}
        title="Liste leeren?"
        message="Alle Einträge werden entfernt."
        confirmLabel="Leeren"
        danger
        onCancel={() => setConfirmClear(false)}
        onConfirm={async () => {
          for (const i of items ?? []) await repos.shopping.remove(i.id)
          setConfirmClear(false)
        }}
      />
    </>
  )
}

function ItemRow({ item, recipeTitle }: { item: ShoppingItem; recipeTitle: Map<string, string> }) {
  const from = item.recipeIds.map((id) => recipeTitle.get(id)).filter(Boolean)
  return (
    <li className="flex items-center">
      <button
        onClick={() => repos.shopping.update(item.id, { checked: !item.checked })}
        aria-pressed={item.checked}
        className="flex min-h-16 flex-1 items-center gap-4 py-2 pl-4 text-left"
      >
        <span
          className={cx(
            'flex size-8 shrink-0 items-center justify-center rounded-full border-2 transition',
            item.checked ? 'border-herb bg-herb text-bg' : 'border-line',
          )}
        >
          {item.checked && <Check size={18} strokeWidth={3} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cx('block text-[1.05rem]', item.checked && 'text-ink-faint line-through')}>
            {(item.quantity != null || item.unit) && <span className="mr-1.5 font-semibold tabular-nums">{displayAmount(item)}</span>}
            {item.name}
          </span>
          {from.length > 0 && <span className="block truncate text-xs text-ink-faint">für {from.join(', ')}</span>}
        </span>
      </button>
      <IconButton label={`${item.name} entfernen`} className="mr-1 size-11" onClick={() => repos.shopping.remove(item.id)}>
        <X size={18} />
      </IconButton>
    </li>
  )
}

/** Mehrere Rezepte auf einmal übernehmen, jeweils mit eigener Portionszahl */
function RecipePicker({ open, onClose, recipes }: { open: boolean; onClose: () => void; recipes: Recipe[] }) {
  const [picked, setPicked] = useState<Record<string, number>>({})
  const count = Object.keys(picked).length
  return (
    <Sheet
      open={open}
      onClose={() => {
        setPicked({})
        onClose()
      }}
      title="Aus Rezepten"
      footer={
        <Button
          className="w-full"
          disabled={!count}
          icon={<ShoppingBasket size={20} />}
          onClick={async () => {
            for (const [id, servings] of Object.entries(picked)) {
              const r = recipes.find((x) => x.id === id)
              if (r) await addRecipeToShopping(r, servings / r.servings)
            }
            setPicked({})
            onClose()
          }}
        >
          {count ? `${count} ${count === 1 ? 'Rezept' : 'Rezepte'} übernehmen` : 'Rezepte auswählen'}
        </Button>
      }
    >
      <p className="mb-3 text-ink-soft">Gleiche Zutaten werden zusammengeführt.</p>
      <ul className="space-y-2 pb-3">
        {recipes.map((r) => {
          const on = r.id in picked
          return (
            <li key={r.id} className={cx('rounded-2xl border-[1.5px] p-2 transition', on ? 'border-accent bg-accent-soft/40' : 'border-line')}>
              <button
                className="flex w-full items-center gap-3 text-left"
                onClick={() =>
                  setPicked((p) => {
                    const n = { ...p }
                    if (on) delete n[r.id]
                    else n[r.id] = r.servings
                    return n
                  })
                }
              >
                <CoverArt imageId={r.coverImageId} title={r.title} className="size-14 shrink-0 rounded-xl text-2xl [&_span]:text-2xl" />
                <span className="min-w-0 flex-1 font-medium">{r.title}</span>
                <span className={cx('mr-1 flex size-7 shrink-0 items-center justify-center rounded-full border-2', on ? 'border-accent bg-accent text-accent-ink' : 'border-line')}>
                  {on && <Check size={16} strokeWidth={3} />}
                </span>
              </button>
              {on && (
                <div className="mt-2 flex items-center justify-end gap-2 pr-1">
                  <span className="text-sm text-ink-soft">{r.servingsUnit || 'Portionen'}</span>
                  <Stepper label="Portionen" value={picked[r.id]} onChange={(n) => setPicked((p) => ({ ...p, [r.id]: n }))} />
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}
