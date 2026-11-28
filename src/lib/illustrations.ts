import { useSyncExternalStore } from 'react'
import { repos } from '@/data'
import type { ID, Recipe } from '@/domain/types'
import { AiError } from '@/ai/errors'
import { coverIllustrationPrompt, getImageProvider, stepIllustrationPrompt } from '@/ai/images'
import { nowIso } from './id'

/**
 * Erzeugt Schritt-Illustrationen nacheinander (Warteschlange), speichert sie
 * lokal (IndexedDB) und hängt sie an den Schritt. Status pro Schritt ist
 * über `useIllustrationStatus` abrufbar.
 */
export type IllustrationState = { status: 'queued' | 'running' } | { status: 'error'; message: string; kind?: AiError['kind'] }

let states = new Map<ID, IllustrationState>()
const listeners = new Set<() => void>()
const queue: { recipeId: ID; stepId: ID }[] = []
let running = false

function set(stepId: ID, s: IllustrationState | null) {
  states = new Map(states)
  if (s) states.set(stepId, s)
  else states.delete(stepId)
  listeners.forEach((l) => l())
}

async function work() {
  if (running) return
  running = true
  try {
    while (queue.length) {
      const job = queue.shift()!
      set(job.stepId, { status: 'running' })
      try {
        const [settings, recipe] = await Promise.all([repos.settings.get(), repos.recipes.get(job.recipeId)])
        const step = recipe?.steps.find((s) => s.id === job.stepId)
        if (!recipe || !step) {
          set(job.stepId, null)
          continue
        }
        const provider = getImageProvider(settings)
        const prompt = stepIllustrationPrompt(recipe, step)
        const blob = await provider.generate(prompt, { aspect: 'landscape' })
        const imageId = await repos.images.put(blob, 'illustration')
        // frisch lesen, damit parallele Änderungen nicht überschrieben werden
        const latest = await repos.recipes.get(job.recipeId)
        if (!latest) continue
        const old = latest.steps.find((s) => s.id === job.stepId)?.illustration?.imageId
        await repos.recipes.update(job.recipeId, {
          steps: latest.steps.map((s) =>
            s.id === job.stepId ? { ...s, illustration: { imageId, prompt, provider: provider.label, generatedAt: nowIso() } } : s,
          ),
        })
        if (old) await repos.images.remove(old)
        set(job.stepId, null)
      } catch (e) {
        const err = e instanceof AiError ? e : new AiError(e instanceof Error ? e.message : String(e))
        set(job.stepId, { status: 'error', message: err.message, kind: err.kind })
        // ohne gültigen Key brauchen die restlichen Jobs gar nicht erst laufen
        if (err.kind === 'no-key' || err.kind === 'auth') {
          for (const j of queue.splice(0)) set(j.stepId, { status: 'error', message: err.message, kind: err.kind })
        }
      }
    }
  } finally {
    running = false
  }
}

export function enqueueIllustration(recipeId: ID, stepId: ID) {
  const s = states.get(stepId)
  if (s && s.status !== 'error') return
  queue.push({ recipeId, stepId })
  set(stepId, { status: 'queued' })
  work()
}

/** Beim ersten Öffnen des Detailmodus: alle fehlenden Illustrationen anstoßen */
export function ensureIllustrations(recipe: Recipe) {
  for (const step of recipe.steps) {
    if (step.illustration) continue
    const s = states.get(step.id)
    if (s) continue // läuft schon oder ist fehlgeschlagen (dann nur per Button erneut)
    enqueueIllustration(recipe.id, step.id)
  }
}

export function useIllustrationStates() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => states,
  )
}

/** Titelbild als KI-Illustration */
export async function generateCoverIllustration(recipe: Recipe): Promise<ID> {
  const settings = await repos.settings.get()
  const provider = getImageProvider(settings)
  const blob = await provider.generate(coverIllustrationPrompt(recipe), { aspect: 'landscape' })
  return repos.images.put(blob, 'cover')
}
