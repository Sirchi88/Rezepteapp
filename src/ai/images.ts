import type { AppSettings, Ingredient, Recipe, Step } from '@/domain/types'
import { base64ToBlob } from '@/lib/image'
import { formatIngredientAmount } from '@/lib/quantity'
import { AiError } from './errors'

/**
 * Austauschbare Bildgenerierung. Neue Anbieter implementieren `ImageProvider`
 * und werden in `getImageProvider` registriert – die UI bleibt unverändert.
 */
export interface ImageProvider {
  id: string
  label: string
  generate(prompt: string, opts: { aspect: 'landscape' | 'square'; signal?: AbortSignal }): Promise<Blob>
}

function openAiProvider(apiKey: string, model: string): ImageProvider {
  return {
    id: 'openai',
    label: `OpenAI (${model})`,
    async generate(prompt, { aspect, signal }) {
      const isDalle = model.startsWith('dall-e')
      const size = aspect === 'square' ? '1024x1024' : isDalle ? '1792x1024' : '1536x1024'
      const res = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        signal,
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          prompt,
          size,
          n: 1,
          ...(isDalle ? { response_format: 'b64_json', quality: 'standard' } : { quality: 'medium', output_format: 'webp' }),
        }),
      })
      if (res.status === 401) throw new AiError('Der API-Key für die Bildgenerierung wurde abgelehnt.', 'auth')
      if (res.status === 429) throw new AiError('Zu viele Bildanfragen – kurz warten und neu versuchen.', 'rate')
      if (!res.ok) {
        let msg = `Bildgenerierung fehlgeschlagen (${res.status})`
        try {
          const j = (await res.json()) as { error?: { message?: string } }
          if (j.error?.message) msg += `: ${j.error.message}`
        } catch {
          /* egal */
        }
        throw new AiError(msg, res.status === 400 ? 'invalid' : 'other')
      }
      const json = (await res.json()) as { data?: { b64_json?: string }[] }
      const b64 = json.data?.[0]?.b64_json
      if (!b64) throw new AiError('Der Bildanbieter hat kein Bild geliefert.')
      return base64ToBlob(b64, isDalle ? 'image/png' : 'image/webp')
    },
  }
}

export function getImageProvider(settings: AppSettings): ImageProvider {
  if (!settings.imageApiKey) throw new AiError('Für Illustrationen brauchst du einen API-Key für die Bildgenerierung (Einstellungen).', 'no-key')
  switch (settings.imageProvider) {
    case 'openai':
    default:
      return openAiProvider(settings.imageApiKey, settings.imageModel || 'gpt-image-1')
  }
}

/** Fester Stil für alle Illustrationen – sorgt für ein einheitliches Kochbuch-Gefühl */
export const STYLE_PROMPT =
  'Warm, hand-drawn cookbook illustration. Loose ink outlines with soft watercolor washes on a creamy off-white paper background with subtle paper texture. ' +
  'Palette: cream, warm terracotta, honey yellow, sage green, soft brown. Gentle natural light, cozy home-kitchen feeling, slightly top-down view, ' +
  'simple composition with generous empty space. No text, no letters, no labels, no logos, no watermark. Hands, if shown, are simple and natural.'

function ingredientsText(ings: Ingredient[]) {
  return ings.map((i) => [formatIngredientAmount(i), i.name].filter(Boolean).join(' ')).join(', ')
}

export function stepIllustrationPrompt(recipe: Recipe, step: Step): string {
  const used = recipe.ingredients.filter((i) => step.ingredientIds.includes(i.id))
  return [
    STYLE_PROMPT,
    `Scene: one moment from preparing "${recipe.title}" (a German home recipe).`,
    `This step (German): "${step.text}"`,
    used.length ? `Ingredients visible in this step: ${ingredientsText(used)}.` : '',
    step.focus
      ? `Most important: clearly show what matters in this step – ${step.focus}`
      : 'Clearly show the key visual cue of this step (texture, color, consistency or technique).',
  ]
    .filter(Boolean)
    .join('\n')
}

export function coverIllustrationPrompt(recipe: Recipe): string {
  return [
    STYLE_PROMPT,
    `Subject: the finished dish "${recipe.title}"${recipe.description ? ` – ${recipe.description}` : ''}, appetizingly served, as a cookbook chapter illustration.`,
    recipe.ingredients.length ? `Key ingredients: ${recipe.ingredients.slice(0, 8).map((i) => i.name).join(', ')}.` : '',
  ]
    .filter(Boolean)
    .join('\n')
}
