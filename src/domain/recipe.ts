import { detectTimers } from '@/lib/timers'
import { matchIngredients } from '@/lib/ingredientMatch'
import { nowIso, uid } from '@/lib/id'
import { RECIPE_SCHEMA_VERSION, type Ingredient, type Recipe, type RecipeContent, type Step } from './types'

export function emptyIngredient(): Ingredient {
  return { id: uid(), quantity: null, unit: '', name: '' }
}

export function emptyStep(): Step {
  return { id: uid(), text: '', ingredientIds: [], timers: [] }
}

export function newRecipe(servings = 4): Recipe {
  const now = nowIso()
  return {
    id: uid(),
    schemaVersion: RECIPE_SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    title: '',
    servings,
    servingsUnit: 'Portionen',
    prepTimeMin: null,
    cookTimeMin: null,
    restTimeMin: null,
    ingredients: [emptyIngredient()],
    steps: [emptyStep()],
    notes: '',
    categoryIds: [],
    tips: [],
    coverImageId: null,
    coverSource: null,
    favorite: false,
    rating: 0,
    lastCookedAt: null,
    cookCount: 0,
    source: { type: 'manual' },
  }
}

export function totalTime(r: Pick<RecipeContent, 'prepTimeMin' | 'cookTimeMin' | 'restTimeMin'>): number {
  return (r.prepTimeMin ?? 0) + (r.cookTimeMin ?? 0) + (r.restTimeMin ?? 0)
}

/**
 * Bereinigt ein Rezept vor dem Speichern: leere Zeilen raus, Zutaten-Referenzen
 * in den Schritten (falls nicht manuell gesetzt) und Timer automatisch erkennen.
 */
export function finalizeRecipe(r: Recipe, opts: { autoLink?: boolean } = {}): Recipe {
  const ingredients = r.ingredients
    .map((i) => ({ ...i, name: i.name.trim(), unit: i.unit.trim() }))
    .filter((i) => i.name)
  const ingIds = new Set(ingredients.map((i) => i.id))
  const steps = r.steps
    .map((s) => ({ ...s, text: s.text.trim() }))
    .filter((s) => s.text)
    .map((s) => {
      const linked = s.ingredientIds.filter((id) => ingIds.has(id))
      const ingredientIds =
        opts.autoLink !== false && linked.length === 0 ? matchIngredients(s.text, ingredients) : linked
      const aiTimers = s.timers.filter((t) => t.origin === 'ai')
      // KI-erkannte Timer behalten, sonst aus dem Text ableiten
      const timers = aiTimers.length ? s.timers : detectTimers(s.text)
      return { ...s, ingredientIds, timers }
    })
  return { ...r, title: r.title.trim(), ingredients, steps }
}
