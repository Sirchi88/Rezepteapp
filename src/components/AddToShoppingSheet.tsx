import { useEffect, useState } from 'react'
import { Check, ShoppingBasket } from 'lucide-react'
import { repos } from '@/data'
import type { Recipe } from '@/domain/types'
import { formatIngredientAmount } from '@/lib/quantity'
import { entriesFromRecipe, mergeIntoList } from '@/lib/shopping'
import { Sheet } from './Sheet'
import { Button, cx } from './ui'

export async function addRecipeToShopping(recipe: Recipe, factor: number, only?: Set<string>) {
  const existing = await repos.shopping.list()
  await repos.shopping.saveMany(mergeIntoList(existing, entriesFromRecipe(recipe, factor, only)))
}

/** Zutaten auswählen (was schon da ist, abwählen) und mit gewählter Portionszahl übernehmen */
export function AddToShoppingSheet({ open, onClose, recipe, servings }: { open: boolean; onClose: (added: number) => void; recipe: Recipe; servings: number }) {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  useEffect(() => {
    if (open) setSelected(new Set(recipe.ingredients.map((i) => i.id)))
  }, [open, recipe.ingredients])
  const factor = servings / recipe.servings
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  return (
    <Sheet
      open={open}
      onClose={() => onClose(0)}
      title="Auf die Einkaufsliste"
      footer={
        <Button
          className="w-full"
          icon={<ShoppingBasket size={20} />}
          disabled={!selected.size}
          onClick={async () => {
            await addRecipeToShopping(recipe, factor, selected)
            onClose(selected.size)
          }}
        >
          {selected.size} {selected.size === 1 ? 'Zutat' : 'Zutaten'} hinzufügen
        </Button>
      }
    >
      <p className="mb-3 text-ink-soft">
        Für {servings} {recipe.servingsUnit || 'Portionen'}. Was du schon zu Hause hast, einfach abwählen.
      </p>
      <ul className="pb-2">
        {recipe.ingredients.map((i) => {
          const on = selected.has(i.id)
          return (
            <li key={i.id}>
              <button onClick={() => toggle(i.id)} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-1 text-left">
                <span className={cx('flex size-7 shrink-0 items-center justify-center rounded-lg border-2 transition', on ? 'border-accent bg-accent text-accent-ink' : 'border-line')}>
                  {on && <Check size={17} strokeWidth={3} />}
                </span>
                <span className={cx('w-20 shrink-0 text-right font-semibold tabular-nums', !on && 'text-ink-faint')}>{formatIngredientAmount(i, factor)}</span>
                <span className={cx(!on && 'text-ink-faint line-through')}>{i.name}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}
