import type { Ingredient } from '@/domain/types'

/** Normalisiert für einfache Vergleiche (Kleinschreibung, Umlaute bleiben) */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-zäöüß0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Wortstamm grob: Plural-/Flexionsendungen entfernen */
function stem(word: string): string {
  return word.replace(/(en|er|n|e|s)$/i, '')
}

const STOP = new Set(['und', 'oder', 'mit', 'von', 'für', 'frisch', 'frische', 'frischer', 'gemahlen', 'gehackt', 'etwas'])

function keyWords(name: string): string[] {
  return normalize(name)
    .split(' ')
    .filter((w) => w.length >= 2 && !STOP.has(w))
}

/**
 * Ordnet einem Schritttext die passenden Zutaten zu (heuristisch):
 * Eine Zutat gilt als verwendet, wenn ein Schlüsselwort ihres Namens (bzw. dessen
 * Wortstamm) im Text vorkommt. Bei zusammengesetzten Wörtern ("Weizenmehl") wird
 * zusätzlich das letzte Wortteil geprüft ("mehl").
 */
export function matchIngredients(stepText: string, ingredients: Ingredient[]): string[] {
  const text = normalize(stepText)
  const words = text.split(' ')
  const ids: string[] = []
  for (const ing of ingredients) {
    const keys = keyWords(ing.name)
    if (!keys.length) continue
    const hit = keys.some((k) => {
      const ks = stem(k)
      return words.some((w) => {
        if (w.length < 2) return false
        const ws = stem(w)
        if (w === k || ws === ks) return true
        if (ks.length >= 4 && (w.startsWith(ks) || w.endsWith(ks))) return true // "Zucchinis", "Vollmilch"
        if (ws.length >= 4 && k.endsWith(ws)) return true // Zutat "Weizenmehl", Text "Mehl"
        return false
      })
    })
    if (hit) ids.push(ing.id)
  }
  return ids
}
