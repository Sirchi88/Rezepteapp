import { describe, expect, it } from 'vitest'
import { aiToRecipe } from '../mapping'
import type { AiRecipe } from '../schema'

const ai: AiRecipe = {
  isRecipe: true,
  problem: null,
  title: 'Vanillekipferl',
  description: '',
  servings: 40,
  servingsUnit: 'Stück',
  prepTimeMin: 30,
  cookTimeMin: 12,
  restTimeMin: null,
  ingredients: [
    { id: 'i1', quantity: 250, quantityMax: null, unit: 'g', name: 'Mehl', note: '', group: '', aiAdded: false, aiFields: [] },
    { id: 'i2', quantity: 1, quantityMax: null, unit: 'Pck.', name: 'Vanillezucker', note: '', group: '', aiAdded: true, aiFields: [] },
    { id: 'i3', quantity: 200, quantityMax: null, unit: 'g', name: 'Butter', note: 'kalt', group: '', aiAdded: false, aiFields: ['quantity'] },
  ],
  steps: [
    { id: 's1', text: 'Mehl und Butter verkneten.', ingredientIds: ['i1', 'i3', 'ix'], timers: [], temperatureC: null, focus: 'Teig glatt', aiAdditions: [], aiAdded: false },
    { id: 's2', text: 'Bei 180 °C 10–12 Minuten backen.', ingredientIds: [], timers: [{ label: 'Backen', durationSec: 600, durationMaxSec: 720 }], temperatureC: 180, focus: '', aiAdditions: ['Bei 180 °C', 'nicht im Text'], aiAdded: false },
  ],
  notes: '',
  aiFields: ['prepTimeMin'],
  tips: ['Noch warm in Vanillezucker wälzen.'],
  categoryIds: ['cat-course-5', 'gibts-nicht'],
  originalText: '',
}

describe('aiToRecipe', () => {
  const r = aiToRecipe(ai, { source: { type: 'image' }, categories: [{ id: 'cat-course-5', name: 'Backen', group: 'course', order: 5, createdAt: '', updatedAt: '' }], model: 'x' })
  it('schlüsselt Zutaten-IDs um', () => {
    const ids = r.ingredients.map((i) => i.id)
    expect(r.steps[0].ingredientIds).toEqual([ids[0], ids[2]])
    expect(ids.every((id) => id.length > 10)).toBe(true)
  })
  it('übernimmt KI-Markierungen', () => {
    expect(r.ingredients[1].origin).toBe('ai')
    expect(r.ingredients[2].aiFields).toEqual(['quantity'])
    expect(r.steps[1].aiAdditions).toEqual(['Bei 180 °C'])
    expect(r.ai?.aiFields).toEqual(['prepTimeMin'])
  })
  it('Kategorien nur gültige, Tipps als Karten, Timer', () => {
    expect(r.categoryIds).toEqual(['cat-course-5'])
    expect(r.tips[0]).toMatchObject({ text: 'Noch warm in Vanillezucker wälzen.', dismissed: false })
    expect(r.steps[1].timers[0]).toMatchObject({ durationSec: 600, durationMaxSec: 720 })
    expect(r.steps[1].timersFromAi).toBe(true)
  })
})
