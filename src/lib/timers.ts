import type { StepTimer } from '@/domain/types'
import { uid } from './id'

/**
 * Erkennt Zeitangaben im Schritttext, z. B.
 * "10 Min. backen", "30 Minuten ruhen lassen", "1,5 Std.", "10–12 Minuten", "1 Stunde 20 Minuten", "45 Sek."
 */
const NUM = String.raw`(\d+(?:[.,]\d+)?|½|eine[nr]?|einer|zwei|drei|vier|fünf|zehn|zwanzig|dreißig)`
const RANGE = String.raw`${NUM}(?:\s*(?:-|–|bis)\s*${NUM})?`
const UNIT = String.raw`(stunden?|std\.?|h\b|minuten?|min\.?|sekunden?|sek\.?|s\b)`
const COMBINED = new RegExp(String.raw`${NUM}\s*(?:stunden?|std\.?|h\b)\s*(?:und\s*)?${NUM}\s*(?:minuten?|min\.?)`, 'gi')
const SINGLE = new RegExp(String.raw`${RANGE}\s*${UNIT}`, 'gi')

const WORDS: Record<string, number> = {
  ein: 1, eine: 1, einen: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, zehn: 10, zwanzig: 20, dreißig: 30, '½': 0.5,
}

function toNumber(s: string | undefined): number | null {
  if (!s) return null
  const w = WORDS[s.toLowerCase()]
  if (w != null) return w
  const n = Number(s.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

function unitFactor(u: string): number {
  const x = u.toLowerCase()
  if (x.startsWith('st') || x === 'h') return 3600
  if (x.startsWith('se') || x === 's') return 1
  return 60
}

const ACTION_WORDS: [RegExp, string][] = [
  [/stehen lassen|stehen|abkühlen/i, 'Ruhen'], [/back/i, 'Backen'], [/koch/i, 'Kochen'], [/köchel|simmer/i, 'Köcheln'], [/ruhen|rasten|gehen lassen|gehen/i, 'Ruhen'],
  [/brat|anbrat/i, 'Braten'], [/kühl|kalt stellen|kühlschrank/i, 'Kühlen'], [/dünst/i, 'Dünsten'], [/rühr|schlag/i, 'Rühren'],
  [/einweich|quell/i, 'Quellen'], [/grill/i, 'Grillen'], [/zieh/i, 'Ziehen lassen'], [/marinier/i, 'Marinieren'],
  [/frittier/i, 'Frittieren'], [/schmor/i, 'Schmoren'], [/garen|gar/i, 'Garen'],
]

function guessLabel(text: string, index: number, length: number): string {
  // Im Deutschen folgt das Verb meist der Zeitangabe ("10 Min. backen") –
  // daher zuerst bis zum Satzende danach suchen, dann im Satz davor.
  const after = text.slice(index + length).split(/[.;!?\n]/)[0]
  const before = text.slice(0, index).split(/[.;!?\n]/).pop() ?? ''
  for (const part of [after, before]) for (const [re, label] of ACTION_WORDS) if (re.test(part)) return label
  return 'Timer'
}

export function detectTimers(text: string): StepTimer[] {
  const timers: StepTimer[] = []
  const used: [number, number][] = []
  const overlaps = (s: number, e: number) => used.some(([a, b]) => s < b && e > a)

  for (const m of text.matchAll(COMBINED)) {
    const h = toNumber(m[1])
    const min = toNumber(m[2])
    if (h == null || min == null) continue
    const start = m.index ?? 0
    used.push([start, start + m[0].length])
    timers.push({ id: uid(), label: guessLabel(text, start, m[0].length), durationSec: Math.round(h * 3600 + min * 60) })
  }
  for (const m of text.matchAll(SINGLE)) {
    const start = m.index ?? 0
    if (overlaps(start, start + m[0].length)) continue
    const a = toNumber(m[1])
    const b = toNumber(m[2])
    if (a == null) continue
    const f = unitFactor(m[3])
    const durationSec = Math.round(a * f)
    if (durationSec < 10) continue
    used.push([start, start + m[0].length])
    timers.push({
      id: uid(),
      label: guessLabel(text, start, m[0].length),
      durationSec,
      ...(b != null && b > a ? { durationMaxSec: Math.round(b * f) } : {}),
    })
  }
  return timers
}

export function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  if (h && m) return `${h} Std. ${m} Min.`
  if (h) return `${h} Std.`
  if (m && s) return `${m} Min. ${s} Sek.`
  if (m) return `${m} Min.`
  return `${s} Sek.`
}

export function formatMinutes(min: number | null | undefined): string {
  if (!min) return ''
  if (min < 60) return `${min} Min.`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h} Std. ${m} Min.` : `${h} Std.`
}

/** "10–12 Min." bzw. "10 Min." */
export function formatTimerRange(t: { durationSec: number; durationMaxSec?: number }): string {
  if (!t.durationMaxSec || t.durationMaxSec <= t.durationSec) return formatDuration(t.durationSec)
  const a = t.durationSec, b = t.durationMaxSec
  if (a % 60 === 0 && b % 60 === 0 && b < 3600) return `${a / 60}–${b / 60} Min.`
  return `${formatDuration(a)} – ${formatDuration(b)}`
}
