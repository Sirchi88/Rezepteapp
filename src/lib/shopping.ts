import type { Ingredient, Recipe, ShoppingItem } from '@/domain/types'
import { nowIso, uid } from './id'
import { COMMON_UNITS, formatNumber, parseQuantity } from './quantity'
import { fold } from './search'

/** Einheiten, die sich ineinander umrechnen lassen (Basis: g bzw. ml) */
const CONVERT: Record<string, { base: string; factor: number }> = {
  g: { base: 'g', factor: 1 },
  kg: { base: 'g', factor: 1000 },
  ml: { base: 'ml', factor: 1 },
  cl: { base: 'ml', factor: 10 },
  dl: { base: 'ml', factor: 100 },
  l: { base: 'ml', factor: 1000 },
}

/** Schreibweisen vereinheitlichen: "EL"/"el"/"Esslöffel" → "EL" */
const UNIT_ALIASES: Record<string, string> = {
  essloeffel: 'EL', el: 'EL', teeloeffel: 'TL', tl: 'TL', gramm: 'g', gr: 'g', kilogramm: 'kg', kilo: 'kg', liter: 'l', milliliter: 'ml',
  stueck: '', stk: '', 'stk.': '', packung: 'Pck.', pck: 'Pck.', paeckchen: 'Pck.', prisen: 'Prise', zehen: 'Zehe', dosen: 'Dose', scheiben: 'Scheibe',
}

export function normalizeUnit(unit: string): string {
  const u = unit.trim()
  const key = fold(u).replace(/\s/g, '')
  if (key in UNIT_ALIASES) return UNIT_ALIASES[key]
  const lower = u.toLowerCase()
  if (lower in CONVERT) return lower
  return u
}

/** Unregelmäßige Plurale, die die Endungsregel nicht erwischt */
const IRREGULAR: Record<string, string> = { eier: 'ei', nuesse: 'nuss', aepfel: 'apfel', walnuesse: 'walnuss', haselnuesse: 'haselnuss', blaetter: 'blatt', kraeuter: 'kraut' }

/** Schlüssel für "gleiche Zutat": Kleinschreibung, Umlaute, Pluralendungen grob entfernt */
export function nameKey(name: string): string {
  return fold(name.replace(/\(.*?\)/g, ''))
    .split(' ')
    .filter((w) => !['frisch', 'frische', 'frischer', 'gross', 'grosse', 'klein', 'kleine', 'mittelgrosse', 'reife', 'reif'].includes(w))
    .map((w) => IRREGULAR[w] ?? (w.length > 4 ? w.replace(/(en|er|n|e|s)$/, '') : w))
    .join(' ')
    .trim()
}

function unitGroup(unit: string) {
  const u = normalizeUnit(unit)
  return CONVERT[u] ? { group: CONVERT[u].base, factor: CONVERT[u].factor } : { group: u, factor: 1 }
}

/** Menge in Basis-Einheit speichern (g/ml), damit sich alles addieren lässt */
function toBase(quantity: number | null, unit: string) {
  const { group, factor } = unitGroup(unit)
  return { quantity: quantity == null ? null : quantity * factor, unit: group }
}

/** Für die Anzeige: 1500 g → 1,5 kg */
export function displayAmount(item: Pick<ShoppingItem, 'quantity' | 'unit'>): string {
  if (item.quantity == null) return item.unit
  let q = item.quantity
  let u = item.unit
  if (u === 'g' && q >= 1000) {
    q /= 1000
    u = 'kg'
  } else if (u === 'ml' && q >= 1000) {
    q /= 1000
    u = 'l'
  }
  return [formatNumber(q, u), u].filter(Boolean).join(' ')
}

export interface NewEntry {
  name: string
  quantity: number | null
  unit: string
  recipeId?: string
}

/**
 * Führt neue Einträge mit der bestehenden Liste zusammen. Gleiche Zutat +
 * kompatible Einheit → Mengen addieren. Bereits abgehakte Einträge werden
 * wieder "offen", wenn neue Menge dazukommt.
 */
export function mergeIntoList(existing: ShoppingItem[], entries: NewEntry[]): ShoppingItem[] {
  const now = nowIso()
  const result = existing.map((i) => ({ ...i }))
  let order = existing.reduce((m, i) => Math.max(m, i.order), 0)
  const touched = new Set<string>()

  for (const e of entries) {
    if (!e.name.trim()) continue
    const base = toBase(e.quantity, e.unit)
    const key = nameKey(e.name)
    const match = result.find(
      (i) => !i.deletedAt && nameKey(i.name) === key && (i.unit === base.unit || i.quantity == null || base.quantity == null),
    )
    if (match) {
      if (match.quantity == null && base.quantity != null) {
        match.quantity = base.quantity
        match.unit = base.unit
      } else if (match.quantity != null && base.quantity != null) {
        match.quantity += base.quantity
      }
      if (e.recipeId && !match.recipeIds.includes(e.recipeId)) match.recipeIds = [...match.recipeIds, e.recipeId]
      if (match.checked) match.checked = false
      match.updatedAt = now
      touched.add(match.id)
    } else {
      const item: ShoppingItem = {
        id: uid(),
        name: e.name.trim(),
        quantity: base.quantity,
        unit: base.unit,
        checked: false,
        recipeIds: e.recipeId ? [e.recipeId] : [],
        manual: !e.recipeId,
        order: ++order,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      }
      result.push(item)
      touched.add(item.id)
    }
  }
  return result.filter((i) => touched.has(i.id))
}

export function entriesFromRecipe(recipe: Recipe, factor: number, only?: Set<string>): NewEntry[] {
  return recipe.ingredients
    .filter((i: Ingredient) => !only || only.has(i.id))
    .map((i) => ({
      name: i.name,
      // bei Spannen die größere Menge einkaufen
      quantity: i.quantity == null ? null : (i.quantityMax ?? i.quantity) * factor,
      unit: i.unit,
      recipeId: recipe.id,
    }))
}

const UNIT_WORDS = new Map(
  [...COMMON_UNITS, 'Gramm', 'Kilo', 'Liter', 'Stk.', 'Stk', 'Packung', 'Päckchen', 'Prisen', 'Zehen', 'Dosen', 'Scheiben', 'Esslöffel', 'Teelöffel'].map((u) => [
    u.toLowerCase(),
    u,
  ]),
)

/** "500 g Hackfleisch", "2 Zwiebeln", "1 Bund Petersilie", "Salz" */
export function parseLine(line: string): NewEntry {
  const s = line.trim().replace(/\s+/g, ' ')
  const m = s.match(/^([\d.,/½¼¾⅓⅔\s–-]+?)\s*([a-zA-ZäöüÄÖÜß.]+)?\s+(.+)$/)
  if (m) {
    const { quantity } = parseQuantity(m[1])
    if (quantity != null) {
      const maybeUnit = m[2]?.toLowerCase()
      if (maybeUnit && UNIT_WORDS.has(maybeUnit)) return { quantity, unit: normalizeUnit(UNIT_WORDS.get(maybeUnit)!), name: m[3] }
      return { quantity, unit: '', name: [m[2], m[3]].filter(Boolean).join(' ') }
    }
  }
  // "200g Mehl" ohne Leerzeichen
  const m2 = s.match(/^(\d+(?:[.,]\d+)?)(g|kg|ml|l)\s+(.+)$/i)
  if (m2) return { quantity: Number(m2[1].replace(',', '.')), unit: m2[2].toLowerCase(), name: m2[3] }
  return { quantity: null, unit: '', name: s }
}
