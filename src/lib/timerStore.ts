import { useSyncExternalStore } from 'react'
import { chime, unlockAudio, vibrate } from './sound'
import { uid } from './id'

export interface RunningTimer {
  id: string
  label: string
  recipeId?: string
  recipeTitle?: string
  stepIndex?: number
  durationSec: number
  /** Zeitpunkt des Ablaufs (ms); bei Pause null */
  endsAt: number | null
  /** verbleibende Sekunden bei Pause */
  pausedRemaining?: number
  ringing: boolean
}

/**
 * Globale Timer-Verwaltung: mehrere Timer parallel, überlebt Seitenwechsel
 * und Reload (Ablaufzeitpunkte in localStorage). Bei Ablauf: Ton + Vibration,
 * wiederholt bis zum Bestätigen (max. 2 Minuten).
 */
const KEY = 'rezepte.timers'
let timers: RunningTimer[] = load()
const listeners = new Set<() => void>()
let ticker: ReturnType<typeof setInterval> | null = null
let ringLoop: ReturnType<typeof setInterval> | null = null
let ringStarted = 0

function load(): RunningTimer[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as RunningTimer[]
  } catch {
    return []
  }
}
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(timers))
  } catch {
    /* egal */
  }
}
function emit() {
  timers = [...timers]
  persist()
  listeners.forEach((l) => l())
  ensureTicker()
}

function tick() {
  const now = Date.now()
  let changed = false
  timers = timers.map((t) => {
    if (!t.ringing && t.endsAt != null && t.endsAt <= now) {
      changed = true
      return { ...t, ringing: true }
    }
    return t
  })
  if (changed) {
    ring()
    emit()
  } else listeners.forEach((l) => l()) // Anzeige aktualisieren
}

function ring() {
  chime()
  vibrate()
  if (ringLoop) return
  ringStarted = Date.now()
  ringLoop = setInterval(() => {
    if (!timers.some((t) => t.ringing) || Date.now() - ringStarted > 120_000) {
      clearInterval(ringLoop!)
      ringLoop = null
      return
    }
    chime()
    vibrate()
  }, 2500)
}

function ensureTicker() {
  const needed = timers.length > 0
  if (needed && !ticker) ticker = setInterval(tick, 250)
  if (!needed && ticker) {
    clearInterval(ticker)
    ticker = null
  }
}
ensureTicker()

export const timerStore = {
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  get: () => timers,
  start(t: { label: string; durationSec: number; recipeId?: string; recipeTitle?: string; stepIndex?: number }) {
    unlockAudio()
    const timer: RunningTimer = { id: uid(), ...t, endsAt: Date.now() + t.durationSec * 1000, ringing: false }
    timers = [...timers, timer]
    emit()
    return timer.id
  },
  pause(id: string) {
    timers = timers.map((t) => (t.id === id && t.endsAt ? { ...t, pausedRemaining: Math.max(0, (t.endsAt - Date.now()) / 1000), endsAt: null } : t))
    emit()
  },
  resume(id: string) {
    unlockAudio()
    timers = timers.map((t) => (t.id === id && t.endsAt == null ? { ...t, endsAt: Date.now() + (t.pausedRemaining ?? 0) * 1000, pausedRemaining: undefined } : t))
    emit()
  },
  addMinute(id: string) {
    timers = timers.map((t) =>
      t.id !== id ? t : t.endsAt == null ? { ...t, pausedRemaining: (t.pausedRemaining ?? 0) + 60 } : { ...t, endsAt: Math.max(t.endsAt, Date.now()) + 60_000, ringing: false },
    )
    emit()
  },
  remove(id: string) {
    timers = timers.filter((t) => t.id !== id)
    emit()
  },
}

export function remainingSec(t: RunningTimer, now = Date.now()) {
  if (t.endsAt == null) return Math.ceil(t.pausedRemaining ?? 0)
  return Math.max(0, Math.ceil((t.endsAt - now) / 1000))
}

export function formatClock(sec: number) {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const mm = String(m).padStart(h ? 2 : 1, '0')
  const ss = String(s).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export function useTimers() {
  return useSyncExternalStore(timerStore.subscribe, timerStore.get)
}
