import type { Category, Ingredient, Recipe, RecipeContent, RecipeSource, Step } from '@/domain/types'
import { newRecipe } from '@/domain/recipe'
import { nowIso, uid } from '@/lib/id'
import type { AiRecipe } from './schema'

const nz = (n: number | null | undefined) => (n != null && n > 0 ? Math.round(n) : null)

/**
 * Überführt die KI-Antwort in das Rezeptmodell: neue stabile UUIDs,
 * Zutaten-Referenzen der Schritte werden umgeschlüsselt, KI-Markierungen übernommen.
 */
export function aiToRecipe(
  ai: AiRecipe,
  opts: { base?: Recipe; source: RecipeSource; categories: Category[]; model: string },
): Recipe {
  const base = opts.base ?? newRecipe(ai.servings || 4)
  const idMap = new Map<string, string>()

  const ingredients: Ingredient[] = ai.ingredients
    .filter((i) => i.name.trim())
    .map((i) => {
      const id = uid()
      idMap.set(i.id, id)
      return {
        id,
        quantity: i.quantity,
        quantityMax: i.quantityMax ?? null,
        unit: i.unit.trim(),
        name: i.name.trim(),
        ...(i.note.trim() ? { note: i.note.trim() } : {}),
        ...(i.group.trim() ? { group: i.group.trim() } : {}),
        ...(i.aiAdded ? { origin: 'ai' as const } : {}),
        ...(i.aiFields.length && !i.aiAdded ? { aiFields: i.aiFields } : {}),
      }
    })

  const steps: Step[] = ai.steps
    .filter((s) => s.text.trim())
    .map((s) => ({
      id: uid(),
      text: s.text.trim(),
      ingredientIds: s.ingredientIds.map((id) => idMap.get(id)).filter((x): x is string => !!x),
      timers: s.timers
        .filter((t) => t.durationSec > 0)
        .map((t) => ({
          id: uid(),
          label: t.label || 'Timer',
          durationSec: Math.round(t.durationSec),
          ...(t.durationMaxSec && t.durationMaxSec > t.durationSec ? { durationMaxSec: Math.round(t.durationMaxSec) } : {}),
        })),
      timersFromAi: true,
      temperatureC: s.temperatureC,
      ...(s.focus.trim() ? { focus: s.focus.trim() } : {}),
      ...(s.aiAdded ? { origin: 'ai' as const } : {}),
      ...(s.aiAdditions.length ? { aiAdditions: s.aiAdditions.filter((a) => a && s.text.includes(a)) } : {}),
    }))

  const validCats = new Set(opts.categories.map((c) => c.id))
  const suggested = ai.categoryIds.filter((id) => validCats.has(id))

  return {
    ...base,
    title: ai.title.trim() || base.title,
    description: ai.description.trim(),
    servings: Math.max(1, Math.round(ai.servings || base.servings)),
    servingsUnit: ai.servingsUnit.trim() || 'Portionen',
    prepTimeMin: nz(ai.prepTimeMin),
    cookTimeMin: nz(ai.cookTimeMin),
    restTimeMin: nz(ai.restTimeMin),
    ingredients,
    steps,
    notes: ai.notes.trim() || base.notes || '',
    tips: ai.tips.filter((t) => t.trim()).map((text) => ({ id: uid(), text: text.trim(), dismissed: false })),
    categoryIds: base.categoryIds.length ? base.categoryIds : suggested,
    source: opts.source,
    ai: {
      enhanced: true,
      model: opts.model,
      enhancedAt: nowIso(),
      aiFields: ai.aiFields,
      suggestedCategoryIds: suggested,
    },
  }
}

/** Inhalt eines Rezepts für das gespeicherte Original */
export function contentOf(r: Recipe): RecipeContent {
  const { title, description, servings, servingsUnit, prepTimeMin, cookTimeMin, restTimeMin, ingredients, steps, notes } = r
  return { title, description, servings, servingsUnit, prepTimeMin, cookTimeMin, restTimeMin, ingredients, steps, notes }
}
