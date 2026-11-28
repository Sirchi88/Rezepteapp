/**
 * Domänenmodell der Rezept-App.
 *
 * Grundsätze:
 * - Alle Entitäten haben stabile UUIDs sowie createdAt/updatedAt (ISO-Strings),
 *   damit ein späterer Sync (z. B. Supabase) per "last write wins" möglich ist.
 * - Gelöschte Datensätze werden per `deletedAt` markiert (Tombstones), statt sie
 *   sofort zu entfernen – nötig für Sync über mehrere Geräte.
 * - Bilder liegen getrennt als Blobs (Tabelle `images`) und werden per ID
 *   referenziert. Für Export/Teilen lässt sich ein Rezept so mitsamt Bildern
 *   in ein Bundle (`RecipeExportBundle`) packen.
 */

export const RECIPE_SCHEMA_VERSION = 1

export type ID = string
export type ISODate = string

/** Basis für alle synchronisierbaren Entitäten */
export interface SyncMeta {
  id: ID
  createdAt: ISODate
  updatedAt: ISODate
  /** Tombstone für Sync; gesetzt = gelöscht */
  deletedAt?: ISODate | null
}

/** Woher ein Feld stammt – für die dezente Markierung von KI-Ergänzungen */
export type Origin = 'user' | 'ai'

export interface Ingredient {
  id: ID
  /** null = "nach Geschmack", "eine Prise" etc. ohne Zahl */
  quantity: number | null
  /** Obere Grenze bei Spannen wie "2–3" */
  quantityMax?: number | null
  unit: string
  name: string
  /** z. B. "fein gehackt", "zimmerwarm" */
  note?: string
  /** Optionale Zwischenüberschrift, z. B. "Für den Teig" */
  group?: string
  /** von der KI ergänzt (ganz oder teilweise) */
  origin?: Origin
  /** einzelne von der KI ergänzte Felder, z. B. ['quantity','unit'] */
  aiFields?: Array<'quantity' | 'unit' | 'name' | 'note'>
}

export interface StepTimer {
  id: ID
  /** z. B. "Backen" */
  label: string
  durationSec: number
  /** Bei Spannen ("10–12 Min.") die obere Grenze */
  durationMaxSec?: number
  origin?: Origin
}

export interface StepIllustration {
  imageId: ID
  prompt: string
  provider: string
  generatedAt: ISODate
}

export interface Step {
  id: ID
  text: string
  /** Referenzen auf Ingredient.id – für Inline-Anzeige "200 g Mehl" */
  ingredientIds: ID[]
  timers: StepTimer[]
  /** Timer stammen von der KI und werden nicht neu aus dem Text abgeleitet */
  timersFromAi?: boolean
  /** Temperatur in °C, falls erkannt/ergänzt */
  temperatureC?: number | null
  /** Kurzer Hinweis, worauf es in diesem Schritt ankommt (für Detailmodus/Illustration) */
  focus?: string
  illustration?: StepIllustration | null
  origin?: Origin
  /** Satzteile, die die KI ergänzt hat (zur Markierung im Text) */
  aiAdditions?: string[]
}

export interface RecipeTip {
  id: ID
  text: string
  dismissed: boolean
}

export type RecipeSourceType = 'manual' | 'image' | 'dictation' | 'import'

export interface RecipeSource {
  type: RecipeSourceType
  /** Originaltext: Diktat-Transkript bzw. OCR-/KI-Rohtext */
  originalText?: string
  /** Original-Screenshots/Fotos (Image-IDs) */
  originalImageIds?: ID[]
  /** Unveränderte Rohfassung des Rezepts vor KI-Überarbeitung */
  originalRecipe?: RecipeContent
  url?: string
  author?: string
}

export interface RecipeAiMeta {
  enhanced: boolean
  model?: string
  enhancedAt?: ISODate
  /** Top-Level-Felder, die die KI ergänzt hat, z. B. ['prepTimeMin','servings'] */
  aiFields?: string[]
  suggestedCategoryIds?: ID[]
}

/** Inhaltlicher Kern eines Rezepts (ohne Sammlungs-Metadaten) */
export interface RecipeContent {
  title: string
  description?: string
  servings: number
  /** Freitext-Einheit, z. B. "Portionen", "Stück", "Blech" */
  servingsUnit?: string
  prepTimeMin?: number | null
  cookTimeMin?: number | null
  restTimeMin?: number | null
  ingredients: Ingredient[]
  steps: Step[]
  notes?: string
}

export interface Recipe extends SyncMeta, RecipeContent {
  schemaVersion: number
  categoryIds: ID[]
  tips: RecipeTip[]
  coverImageId?: ID | null
  coverSource?: 'photo' | 'ai' | null
  favorite: boolean
  /** 0 = unbewertet, 1–5 Sterne */
  rating: number
  lastCookedAt?: ISODate | null
  cookCount: number
  source: RecipeSource
  ai?: RecipeAiMeta
  /** Für späteres Teilen: öffentliche/Share-ID */
  shareId?: string | null
}

export type CategoryGroup = 'course' | 'occasion' | 'custom'

export interface Category extends SyncMeta {
  name: string
  group: CategoryGroup
  order: number
  /** optionales Emoji/Icon */
  icon?: string
}

export interface StoredImage extends SyncMeta {
  blob: Blob
  mime: string
  width?: number
  height?: number
  kind: 'cover' | 'illustration' | 'source'
}

export interface ShoppingItem extends SyncMeta {
  name: string
  quantity: number | null
  unit: string
  checked: boolean
  /** Herkunft: aus welchen Rezepten (leer = manuell) */
  recipeIds: ID[]
  manual: boolean
  order: number
}

export type ViewMode = 'simple' | 'detailed'

export interface AppSettings {
  claudeApiKey: string
  claudeModel: string
  imageProvider: 'openai'
  /** Modell des Bildanbieters, z. B. "gpt-image-1" */
  imageModel: string
  imageApiKey: string
  whisperApiKey: string
  tipsEnabled: boolean
  defaultViewMode: ViewMode
  defaultServings: number
}

/** Austauschformat für Export/Teilen (später) */
export interface RecipeExportBundle {
  format: 'rezepteapp.recipe'
  version: number
  exportedAt: ISODate
  recipes: Recipe[]
  categories: Pick<Category, 'id' | 'name' | 'group'>[]
  images: { id: ID; mime: string; dataBase64: string }[]
}
