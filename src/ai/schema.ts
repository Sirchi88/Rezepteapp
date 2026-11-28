import { z } from 'zod'

/**
 * Festes JSON-Schema für alle KI-Antworten rund um Rezepte.
 * Zutaten haben IDs (i1, i2 …), Schritte referenzieren diese IDs.
 */
export const AiIngredient = z.object({
  id: z.string().describe('Kurze, eindeutige ID wie "i1"'),
  quantity: z.number().nullable().describe('Menge als Zahl (0.5 statt 1/2); null bei "nach Geschmack"'),
  quantityMax: z.number().nullable().describe('Obere Grenze bei Spannen wie 2–3, sonst null'),
  unit: z.string().describe('Einheit, z. B. g, ml, EL, TL, Prise, Bund; leer bei Stückzahlen'),
  name: z.string(),
  note: z.string().describe('Zusatz wie "zimmerwarm" oder leer'),
  group: z.string().describe('Zwischenüberschrift wie "Für den Teig" oder leer'),
  aiAdded: z.boolean().describe('true, wenn die ganze Zutat von dir ergänzt wurde'),
  aiFields: z.array(z.enum(['quantity', 'unit', 'name', 'note'])).describe('Felder, die du ergänzt/geschätzt hast'),
})

export const AiTimer = z.object({
  label: z.string().describe('Kurzes Verb, z. B. "Backen", "Ruhen"'),
  durationSec: z.number(),
  durationMaxSec: z.number().nullable(),
})

export const AiStep = z.object({
  id: z.string().describe('Kurze ID wie "s1"'),
  text: z.string().describe('Vollständiger, gut lesbarer Schritt auf Deutsch'),
  ingredientIds: z.array(z.string()).describe('IDs der Zutaten, die in diesem Schritt verwendet werden'),
  timers: z.array(AiTimer).describe('Im Schritt genannte Wartezeiten/Garzeiten'),
  temperatureC: z.number().nullable(),
  focus: z.string().describe('Ein Satz: worauf es in diesem Schritt ankommt (sichtbares Merkmal, z. B. Teigkonsistenz)'),
  aiAdditions: z.array(z.string()).describe('Wörtliche Textstellen aus "text", die du ergänzt hast (z. B. "bei 180 °C")'),
  aiAdded: z.boolean().describe('true, wenn der ganze Schritt von dir ergänzt wurde'),
})

export const AiRecipe = z.object({
  isRecipe: z.boolean().describe('false, wenn die Eingabe kein Rezept enthält'),
  problem: z.string().nullable().describe('Kurzer Hinweis für die Nutzerin, falls etwas unlesbar/unklar war, sonst null'),
  title: z.string(),
  description: z.string().describe('Ein einladender Satz oder leer'),
  servings: z.number(),
  servingsUnit: z.string().describe('z. B. "Portionen", "Stück", "Blech"'),
  prepTimeMin: z.number().nullable(),
  cookTimeMin: z.number().nullable(),
  restTimeMin: z.number().nullable(),
  ingredients: z.array(AiIngredient),
  steps: z.array(AiStep),
  notes: z.string(),
  aiFields: z
    .array(z.enum(['title', 'description', 'servings', 'prepTimeMin', 'cookTimeMin', 'restTimeMin']))
    .describe('Oberste Felder, die du ergänzt oder geschätzt hast'),
  tips: z.array(z.string()).describe('0–3 kurze, konkrete Zusatztipps passend zum Rezept'),
  categoryIds: z.array(z.string()).describe('Passende Kategorie-IDs aus der vorgegebenen Liste'),
  originalText: z.string().describe('Wörtliche Abschrift des Quelltextes (bei Bildern), sonst leer'),
})
export type AiRecipe = z.infer<typeof AiRecipe>

export const AiCategorySuggestion = z.object({
  categoryIds: z.array(z.string()),
})
