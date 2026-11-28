/** Parsen, Formatieren und Skalieren von Mengenangaben (deutsch). */

const UNICODE_FRACTIONS: Record<string, number> = {
  '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875,
}

function parseSingle(raw: string): number | null {
  let s = raw.trim()
  if (!s) return null
  let total = 0
  // Unicode-Brüche, ggf. mit ganzer Zahl davor ("1½")
  for (const [ch, val] of Object.entries(UNICODE_FRACTIONS)) {
    if (s.includes(ch)) {
      total += val
      s = s.replace(ch, '').trim()
    }
  }
  if (!s) return total
  // "1 1/2"
  const mixed = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/)
  if (mixed) return total + Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])
  const frac = s.match(/^(\d+)\s*\/\s*(\d+)$/)
  if (frac) return Number(frac[2]) === 0 ? null : total + Number(frac[1]) / Number(frac[2])
  const num = s.replace(',', '.')
  if (/^\d*\.?\d+$/.test(num)) return total + Number(num)
  return null
}

/** Parst z. B. "200", "1,5", "1/2", "1½", "2-3", "2 – 3" */
export function parseQuantity(input: string): { quantity: number | null; quantityMax: number | null } {
  const s = input.trim()
  if (!s) return { quantity: null, quantityMax: null }
  const range = s.split(/\s*(?:-|–|—|bis)\s*/)
  if (range.length === 2) {
    const a = parseSingle(range[0])
    const b = parseSingle(range[1])
    if (a != null && b != null) return { quantity: a, quantityMax: b }
  }
  return { quantity: parseSingle(s), quantityMax: null }
}

/** Einheiten, bei denen Brüche (½, ¼) natürlicher sind als Dezimalzahlen */
const FRACTION_UNITS = new Set([
  '', 'stück', 'stk', 'stk.', 'el', 'tl', 'tasse', 'tassen', 'becher', 'dose', 'dosen', 'bund', 'pck', 'pck.',
  'päckchen', 'prise', 'prisen', 'zehe', 'zehen', 'scheibe', 'scheiben', 'cup', 'cups', 'msp', 'msp.', 'glas',
])

/** Einheiten mit großen Zahlen: auf sinnvolle Schritte runden */
const METRIC_UNITS = new Set(['g', 'ml', 'kg', 'l', 'cl', 'dl'])

const NICE_FRACTIONS: [number, string][] = [
  [0, ''], [0.125, '⅛'], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'], [1, ''],
]

function formatGermanDecimal(n: number, maxDigits = 2): string {
  return n.toLocaleString('de-DE', { maximumFractionDigits: maxDigits })
}

/** Rundet "sinnvoll" je nach Einheit und Größenordnung */
export function roundSmart(value: number, unit: string): number {
  const u = unit.trim().toLowerCase()
  if (METRIC_UNITS.has(u) && (u === 'g' || u === 'ml')) {
    if (value >= 1000) return Math.round(value / 50) * 50
    if (value >= 500) return Math.round(value / 10) * 10
    if (value >= 50) return Math.round(value / 5) * 5
    if (value >= 10) return Math.round(value)
    return Math.round(value * 2) / 2
  }
  if (METRIC_UNITS.has(u)) {
    // kg, l: auf 0,05 genau
    return Math.round(value * 20) / 20
  }
  if (value >= 10) return Math.round(value)
  return Math.round(value * 100) / 100
}

function formatFraction(value: number): string {
  const whole = Math.floor(value + 1e-9)
  const rest = value - whole
  let best = NICE_FRACTIONS[0]
  let bestDiff = Infinity
  for (const f of NICE_FRACTIONS) {
    const d = Math.abs(rest - f[0])
    if (d < bestDiff) {
      best = f
      bestDiff = d
    }
  }
  const w = best[0] === 1 ? whole + 1 : whole
  if (!best[1]) return String(w)
  return w === 0 ? best[1] : `${w}${best[1]}`
}

export function formatNumber(value: number, unit: string): string {
  const u = unit.trim().toLowerCase()
  const r = roundSmart(value, unit)
  if (FRACTION_UNITS.has(u) && r < 10) return formatFraction(r)
  return formatGermanDecimal(r)
}

export function formatQuantity(q: number | null | undefined, qMax: number | null | undefined, unit: string): string {
  if (q == null) return ''
  const a = formatNumber(q, unit)
  if (qMax != null && qMax !== q) return `${a}–${formatNumber(qMax, unit)}`
  return a
}

/** Für Eingabefelder: Zahl zurück in editierbaren Text */
export function quantityToInput(q: number | null | undefined, qMax?: number | null): string {
  if (q == null) return ''
  const f = (n: number) => formatGermanDecimal(Math.round(n * 1000) / 1000, 3)
  return qMax != null ? `${f(q)}-${f(qMax)}` : f(q)
}

export function scaleQuantity(q: number | null | undefined, factor: number): number | null {
  if (q == null) return null
  return q * factor
}

/** "200 g Mehl" – vollständige Zutatenzeile */
export function formatIngredientAmount(
  ing: { quantity: number | null; quantityMax?: number | null; unit: string },
  factor = 1,
): string {
  const q = formatQuantity(scaleQuantity(ing.quantity, factor), scaleQuantity(ing.quantityMax ?? null, factor), ing.unit)
  return [q, ing.unit].filter(Boolean).join(' ')
}

export const COMMON_UNITS = [
  'g', 'kg', 'ml', 'l', 'EL', 'TL', 'Prise', 'Stück', 'Pck.', 'Bund', 'Zehe', 'Dose', 'Becher', 'Tasse', 'Scheibe', 'Msp.', 'cl',
]
