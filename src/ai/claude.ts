import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import type { AppSettings, Category, Recipe } from '@/domain/types'
import { blobToBase64, resizeImage } from '@/lib/image'
import { AiCategorySuggestion, AiRecipe } from './schema'
import { SYSTEM_PROMPT, categoryList, taskInstructions } from './prompts'

import { AiError } from './errors'

function client(settings: AppSettings) {
  if (!settings.claudeApiKey) throw new AiError('Bitte hinterlege zuerst deinen Claude API-Key in den Einstellungen.', 'no-key')
  // Persönliche Nutzung ohne Server: Der Key liegt nur lokal im Browser.
  // dangerouslyAllowBrowser setzt den Header "anthropic-dangerous-direct-browser-access".
  return new Anthropic({ apiKey: settings.claudeApiKey, dangerouslyAllowBrowser: true, maxRetries: 2 })
}

function translateError(e: unknown): AiError {
  if (e instanceof AiError) return e
  if (e instanceof Anthropic.AuthenticationError) return new AiError('Der Claude API-Key wurde abgelehnt. Bitte prüfe ihn in den Einstellungen.', 'auth')
  if (e instanceof Anthropic.PermissionDeniedError) return new AiError('Dieser API-Key hat keinen Zugriff auf das gewählte Modell.', 'auth')
  if (e instanceof Anthropic.RateLimitError) return new AiError('Gerade zu viele Anfragen – bitte in einer Minute nochmal versuchen.', 'rate')
  if (e instanceof Anthropic.BadRequestError) return new AiError(`Die Anfrage wurde abgelehnt: ${e.message}`, 'invalid')
  if (e instanceof Anthropic.APIConnectionError) return new AiError('Keine Verbindung zur KI. Bist du online?', 'network')
  if (e instanceof Anthropic.APIError) return new AiError(`KI-Fehler (${e.status ?? '?'}): ${e.message}`, 'other')
  return new AiError(e instanceof Error ? e.message : String(e))
}

type ContentBlock = Anthropic.Beta.BetaContentBlockParam

async function runRecipeRequest(settings: AppSettings, content: ContentBlock[], signal?: AbortSignal): Promise<AiRecipe> {
  try {
    const response = await client(settings).beta.messages.parse(
      {
        model: settings.claudeModel || 'claude-opus-5-5',
        max_tokens: 16000,
        // Bei einer Ablehnung durch Sicherheitsfilter springt automatisch ein anderes Modell ein
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content }],
        output_config: { effort: 'medium', format: betaZodOutputFormat(AiRecipe) },
      },
      { signal },
    )
    if (response.stop_reason === 'refusal') throw new AiError('Die KI konnte diese Anfrage nicht bearbeiten.', 'refusal')
    if (response.stop_reason === 'max_tokens') throw new AiError('Das Rezept war zu lang für eine Antwort. Versuch es mit weniger Bildern.', 'other')
    const parsed = response.parsed_output
    if (!parsed) throw new AiError('Die Antwort der KI war unvollständig. Bitte nochmal versuchen.', 'invalid')
    if (!parsed.isRecipe) throw new AiError(parsed.problem || 'Darin konnte ich kein Rezept erkennen.', 'invalid')
    return parsed
  } catch (e) {
    if (signal?.aborted) throw new AiError('Abgebrochen.', 'other')
    throw translateError(e)
  }
}

interface Ctx {
  settings: AppSettings
  categories: Category[]
  signal?: AbortSignal
}

const instructions = (ctx: Ctx) =>
  taskInstructions({ categories: ctx.categories, tips: ctx.settings.tipsEnabled, servingsDefault: ctx.settings.defaultServings })

/** Bilder (Screenshots, Fotos, Rezeptkarten) → strukturiertes Rezept */
export async function recipeFromImages(images: Blob[], note: string, ctx: Ctx): Promise<AiRecipe> {
  const blocks: ContentBlock[] = []
  for (const [i, img] of images.entries()) {
    // ~1568 px lange Kante reicht der Bilderkennung und spart Tokens
    const { blob } = await resizeImage(img, 1568, 0.85)
    blocks.push({ type: 'text', text: `Bild ${i + 1} von ${images.length}:` })
    blocks.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: await blobToBase64(blob) } })
  }
  blocks.push({
    type: 'text',
    text: `Erstelle aus ${images.length > 1 ? 'diesen Bildern' : 'diesem Bild'} ein strukturiertes Rezept. Schreibe den erkennbaren Rezepttext zusätzlich wörtlich in "originalText".
${note.trim() ? `\nHinweis der Nutzerin: ${note.trim()}\n` : ''}
${instructions(ctx)}`,
  })
  return runRecipeRequest(ctx.settings, blocks, ctx.signal)
}

/** Frei gesprochenes Diktat → strukturiertes Rezept */
export async function recipeFromDictation(transcript: string, ctx: Ctx): Promise<AiRecipe> {
  return runRecipeRequest(
    ctx.settings,
    [
      {
        type: 'text',
        text: `Hier ist ein frei gesprochenes Diktat (automatisch transkribiert, kann Erkennungsfehler enthalten). Mach daraus ein strukturiertes Rezept. "originalText" bleibt leer.

<diktat>
${transcript.trim()}
</diktat>

${instructions(ctx)}`,
      },
    ],
    ctx.signal,
  )
}

/** Vorhandenes (z. B. manuell erfasstes) Rezept überarbeiten */
export async function enhanceRecipe(recipe: Recipe, ctx: Ctx): Promise<AiRecipe> {
  const plain = {
    title: recipe.title,
    description: recipe.description,
    servings: recipe.servings,
    servingsUnit: recipe.servingsUnit,
    prepTimeMin: recipe.prepTimeMin,
    cookTimeMin: recipe.cookTimeMin,
    restTimeMin: recipe.restTimeMin,
    ingredients: recipe.ingredients.map((i) => ({ quantity: i.quantity, quantityMax: i.quantityMax, unit: i.unit, name: i.name, note: i.note, group: i.group })),
    steps: recipe.steps.map((s) => s.text),
    notes: recipe.notes,
  }
  return runRecipeRequest(
    ctx.settings,
    [
      {
        type: 'text',
        text: `Überarbeite dieses Rezept: strukturieren, sprachlich glätten, Fehlendes ergänzen (und markieren). Die Reihenfolge der Zutaten bleibt erhalten. "originalText" bleibt leer.

<rezept>
${JSON.stringify(plain, null, 2)}
</rezept>

${instructions(ctx)}`,
      },
    ],
    ctx.signal,
  )
}

/** Nur Kategorien vorschlagen (beim Speichern manueller Rezepte) */
export async function suggestCategories(recipe: Recipe, ctx: Ctx): Promise<string[]> {
  try {
    const response = await client(ctx.settings).beta.messages.parse(
      {
        model: ctx.settings.claudeModel || 'claude-opus-5-5',
        max_tokens: 2000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'low', format: betaZodOutputFormat(AiCategorySuggestion) },
        messages: [
          {
            role: 'user',
            content: `Wähle 1–4 passende Kategorien (IDs) für dieses Rezept.

Kategorien:
${categoryList(ctx.categories)}

Rezept: ${recipe.title}
Zutaten: ${recipe.ingredients.map((i) => i.name).join(', ')}
Zubereitung: ${recipe.steps.map((s) => s.text).join(' ').slice(0, 1500)}`,
          },
        ],
      },
      { signal: ctx.signal },
    )
    const valid = new Set(ctx.categories.map((c) => c.id))
    return (response.parsed_output?.categoryIds ?? []).filter((id) => valid.has(id))
  } catch (e) {
    throw translateError(e)
  }
}
