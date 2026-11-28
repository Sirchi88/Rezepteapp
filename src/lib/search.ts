import type { Recipe } from '@/domain/types'

/** Kleinbuchstaben, Umlaute vereinheitlichen, Satzzeichen weg */
export function fold(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Füllwörter natürlicher Fragen ("Was kann ich mit Zucchini machen?") */
const STOP = new Set(
  'was wie kann koennte ich ich man wir mit und oder aus dem den der die das ein eine einen einem mal machen kochen backen rezept rezepte rezepten fuer etwas habe hab noch zu von gibt es auf in im ohne gericht gerichte essen idee ideen'.split(' '),
)

export function searchTerms(query: string): string[] {
  return fold(query)
    .split(' ')
    .filter((t) => t.length >= 2 && !STOP.has(t))
}

function stem(t: string) {
  return t.length > 4 ? t.replace(/(en|er|n|e|s)$/, '') : t
}

export interface SearchHit {
  recipe: Recipe
  score: number
  /** Zutaten, die zu den Suchbegriffen passen */
  matchedIngredients: string[]
}

/**
 * Durchsucht Titel, Beschreibung und Zutaten. Alle Begriffe müssen irgendwo
 * vorkommen (UND-Verknüpfung). Titeltreffer zählen mehr als Zutatentreffer.
 */
export function searchRecipes(recipes: Recipe[], query: string): SearchHit[] {
  const terms = searchTerms(query)
  if (!terms.length) return recipes.map((recipe) => ({ recipe, score: 0, matchedIngredients: [] }))
  const hits: SearchHit[] = []
  for (const recipe of recipes) {
    const title = fold(recipe.title)
    const desc = fold(recipe.description ?? '')
    const ings = recipe.ingredients.map((i) => ({ name: i.name, f: fold(i.name) }))
    let score = 0
    const matched = new Set<string>()
    let all = true
    for (const t of terms) {
      const s = stem(t)
      let found = false
      if (title.includes(s)) {
        score += title.startsWith(s) ? 12 : 8
        found = true
      }
      for (const ing of ings) {
        if (ing.f.includes(s)) {
          score += 5
          matched.add(ing.name)
          found = true
        }
      }
      if (!found && desc.includes(s)) {
        score += 2
        found = true
      }
      if (!found) {
        all = false
        break
      }
    }
    if (all) hits.push({ recipe, score, matchedIngredients: [...matched] })
  }
  return hits.sort((a, b) => b.score - a.score)
}
