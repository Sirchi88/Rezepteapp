/** Ersatz für das Claude-SDK in der Demo-Vorschau (dort sind externe Aufrufe gesperrt) */
import { AiError } from '@/ai/errors'

const unavailable = async (): Promise<never> => {
  throw new AiError('In dieser Vorschau sind KI-Funktionen nicht verfügbar – in der installierten App mit eigenem API-Key schon.', 'other')
}

export const recipeFromImages = unavailable
export const recipeFromDictation = unavailable
export const enhanceRecipe = unavailable
export const suggestCategories = unavailable
