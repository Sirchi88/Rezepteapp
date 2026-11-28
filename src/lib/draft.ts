import type { Recipe } from '@/domain/types'

/** Entwurf für den Prüf-Screen (überlebt Reload im selben Tab) */
const KEY = 'rezepte.review-draft'
let memory: Recipe | null = null

export function setReviewDraft(r: Recipe) {
  memory = r
  try {
    sessionStorage.setItem(KEY, JSON.stringify(r))
  } catch {
    /* privater Modus o. Ä. – Speicher im RAM reicht */
  }
}

export function getReviewDraft(): Recipe | null {
  if (memory) return memory
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Recipe) : null
  } catch {
    return null
  }
}

export function clearReviewDraft() {
  memory = null
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    /* egal */
  }
}
