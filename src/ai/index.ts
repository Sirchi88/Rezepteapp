/**
 * Öffentliche KI-Schnittstelle. Das Anthropic-SDK wird erst beim ersten
 * KI-Aufruf nachgeladen, damit der Start der App schlank bleibt.
 */
import type * as Claude from './claude'

export { AiError, CLAUDE_MODELS } from './errors'

const load = () => import('./claude')

export const recipeFromImages: typeof Claude.recipeFromImages = async (...a) => (await load()).recipeFromImages(...a)
export const recipeFromDictation: typeof Claude.recipeFromDictation = async (...a) => (await load()).recipeFromDictation(...a)
export const enhanceRecipe: typeof Claude.enhanceRecipe = async (...a) => (await load()).enhanceRecipe(...a)
export const suggestCategories: typeof Claude.suggestCategories = async (...a) => (await load()).suggestCategories(...a)
