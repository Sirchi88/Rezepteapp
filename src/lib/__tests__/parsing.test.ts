import { describe, expect, it } from 'vitest'
import { formatIngredientAmount, formatNumber, parseQuantity } from '../quantity'
import { detectTimers } from '../timers'
import { matchIngredients } from '../ingredientMatch'

describe('parseQuantity', () => {
  it.each([
    ['200', 200, null],
    ['1,5', 1.5, null],
    ['1/2', 0.5, null],
    ['1 1/2', 1.5, null],
    ['1½', 1.5, null],
    ['2-3', 2, 3],
    ['2 – 3', 2, 3],
    ['', null, null],
    ['etwas', null, null],
  ])('%s', (input, q, max) => {
    expect(parseQuantity(input)).toEqual({ quantity: q, quantityMax: max })
  })
})

describe('formatNumber', () => {
  it('nutzt Brüche bei EL/Stück', () => {
    expect(formatNumber(0.5, 'EL')).toBe('½')
    expect(formatNumber(1.5, '')).toBe('1½')
    expect(formatNumber(0.33, 'TL')).toBe('⅓')
  })
  it('rundet Gramm sinnvoll', () => {
    expect(formatNumber(333.33, 'g')).toBe('335')
    expect(formatNumber(375, 'g')).toBe('375')
    expect(formatNumber(666.6, 'g')).toBe('670')
    expect(formatNumber(66.6, 'g')).toBe('65')
    expect(formatNumber(1666, 'g')).toBe('1.650')
  })
  it('Dezimalkomma bei kg', () => {
    expect(formatNumber(1.25, 'kg')).toBe('1,25')
  })
  it('skaliert Spannen', () => {
    expect(formatIngredientAmount({ quantity: 2, quantityMax: 3, unit: 'EL' }, 2)).toBe('4–6 EL')
  })
})

describe('detectTimers', () => {
  it('erkennt Minuten', () => {
    const [t] = detectTimers('Im Ofen 10 Min. backen.')
    expect(t.durationSec).toBe(600)
    expect(t.label).toBe('Backen')
  })
  it('erkennt Spannen und Stunden', () => {
    const t = detectTimers('Teig 1,5 Stunden gehen lassen, dann 25–30 Minuten backen.')
    expect(t.map((x) => x.durationSec)).toEqual([5400, 1500])
    expect(t[1].durationMaxSec).toBe(1800)
  })
  it('erkennt kombinierte Angaben', () => {
    const t = detectTimers('1 Std. 20 Min. schmoren')
    expect(t).toHaveLength(1)
    expect(t[0].durationSec).toBe(4800)
  })
  it('nimmt das Verb nach der Zeitangabe', () => {
    expect(detectTimers('Eigelb mit Milch glatt rühren und 10 Min. stehen lassen.')[0].label).toBe('Ruhen')
    expect(detectTimers('Den Teig 1 Stunde kalt stellen.')[0].label).toBe('Kühlen')
  })
  it('ignoriert Temperaturen und Mengen', () => {
    expect(detectTimers('Bei 180 °C mit 200 g Zucker')).toHaveLength(0)
  })
})

describe('matchIngredients', () => {
  const ings = [
    { id: 'a', quantity: 200, unit: 'g', name: 'Weizenmehl' },
    { id: 'b', quantity: 2, unit: '', name: 'Eier' },
    { id: 'c', quantity: 100, unit: 'g', name: 'Butter (zimmerwarm)' },
    { id: 'd', quantity: 1, unit: '', name: 'Zucchini' },
  ]
  it('findet Zutaten auch flektiert/zusammengesetzt', () => {
    expect(matchIngredients('Das Mehl mit dem Ei und der Butter verrühren.', ings)).toEqual(['a', 'b', 'c'])
    expect(matchIngredients('Zucchini in Scheiben schneiden', ings)).toEqual(['d'])
  })
})

import { searchRecipes, searchTerms } from '../search'
import { newRecipe } from '@/domain/recipe'

describe('searchRecipes', () => {
  const mk = (title: string, ings: string[]) => {
    const r = newRecipe()
    r.title = title
    r.ingredients = ings.map((name, i) => ({ id: String(i), quantity: 1, unit: '', name }))
    return r
  }
  const list = [mk('Zucchini-Puffer', ['Zucchini', 'Ei']), mk('Gemüselasagne', ['Zucchinis', 'Tomaten']), mk('Apfelkuchen', ['Äpfel', 'Mehl'])]
  it('versteht natürliche Fragen', () => {
    expect(searchTerms('Was kann ich mit Zucchini machen?')).toEqual(['zucchini'])
    const hits = searchRecipes(list, 'Was kann ich mit Zucchini machen?')
    expect(hits.map((h) => h.recipe.title)).toEqual(['Zucchini-Puffer', 'Gemüselasagne'])
    expect(hits[1].matchedIngredients).toEqual(['Zucchinis'])
  })
  it('Umlaute egal', () => {
    expect(searchRecipes(list, 'apfel').map((h) => h.recipe.title)).toEqual(['Apfelkuchen'])
    expect(searchRecipes(list, 'gemuese').length).toBe(1)
  })
})
