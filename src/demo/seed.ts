import { repos } from '@/data'
import { finalizeRecipe, newRecipe } from '@/domain/recipe'
import type { Ingredient, Recipe, Step } from '@/domain/types'
import { uid } from '@/lib/id'
import { mergeIntoList, entriesFromRecipe } from '@/lib/shopping'

type I = [number | null, string, string, Partial<Ingredient>?]
type S = [string, number[], Partial<Step>?]

function build(r: {
  title: string
  description?: string
  servings: number
  servingsUnit?: string
  times: [number | null, number | null, number | null]
  cats: string[]
  ings: I[]
  steps: S[]
  notes?: string
  tips?: string[]
  favorite?: boolean
  rating?: number
  cookedDaysAgo?: number
  ai?: { fields: string[]; source: Recipe['source'] }
}): Recipe {
  const base = newRecipe(r.servings)
  const ingredients: Ingredient[] = r.ings.map(([quantity, unit, name, extra]) => ({ id: uid(), quantity, unit, name, ...extra }))
  const steps: Step[] = r.steps.map(([text, used, extra]) => ({
    id: uid(),
    text,
    ingredientIds: used.map((i) => ingredients[i].id),
    timers: [],
    ...extra,
  }))
  const cooked = r.cookedDaysAgo != null ? new Date(Date.now() - r.cookedDaysAgo * 86400000).toISOString() : null
  return finalizeRecipe(
    {
      ...base,
      title: r.title,
      description: r.description ?? '',
      servings: r.servings,
      servingsUnit: r.servingsUnit ?? 'Portionen',
      prepTimeMin: r.times[0],
      cookTimeMin: r.times[1],
      restTimeMin: r.times[2],
      ingredients,
      steps,
      notes: r.notes ?? '',
      categoryIds: r.cats,
      tips: (r.tips ?? []).map((text) => ({ id: uid(), text, dismissed: false })),
      favorite: !!r.favorite,
      rating: r.rating ?? 0,
      lastCookedAt: cooked,
      cookCount: cooked ? 2 : 0,
      source: r.ai?.source ?? { type: 'manual' },
      ...(r.ai ? { ai: { enhanced: true, model: 'claude-opus-5-5', aiFields: r.ai.fields, suggestedCategoryIds: r.cats } } : {}),
    },
    { autoLink: true },
  )
}

/** Beispielrezepte für die Demo – nur, wenn die Sammlung noch leer ist */
export async function seedDemo() {
  if ((await repos.recipes.list()).length) return
  const recipes = [
    build({
      title: 'Vanillekipferl',
      description: 'Zarte Mürbeteig-Hörnchen mit Mandeln – der Klassiker auf jedem Plätzchenteller.',
      servings: 40,
      servingsUnit: 'Stück',
      times: [30, 12, 30],
      cats: ['cat-course-5', 'cat-occasion-0'],
      favorite: true,
      rating: 5,
      cookedDaysAgo: 3,
      ings: [
        [250, 'g', 'Mehl'],
        [100, 'g', 'gemahlene Mandeln'],
        [200, 'g', 'Butter', { note: 'kalt', aiFields: ['quantity'] }],
        [80, 'g', 'Zucker'],
        [2, 'Pck.', 'Vanillezucker', { note: 'zum Wälzen', origin: 'ai' }],
        [2, 'EL', 'Puderzucker'],
      ],
      steps: [
        ['Mehl, Mandeln, Zucker und die kalte Butter in Stücken rasch zu einem glatten Teig verkneten.', [0, 1, 2, 3], { focus: 'Der Teig ist glatt und klebt nicht mehr an den Händen.' }],
        ['Den Teig in Folie gewickelt 30 Minuten kalt stellen.', [], { aiAdditions: ['30 Minuten'], focus: 'Der Teig ist durchgekühlt und fest.' }],
        ['Kleine Hörnchen formen und bei 175 °C Ober-/Unterhitze 10–12 Minuten backen, bis die Spitzen leicht golden sind.', [], { aiAdditions: ['bei 175 °C Ober-/Unterhitze'], focus: 'Nur die Spitzen sind hellgolden – der Rest bleibt hell.' }],
        ['Vanillezucker und Puderzucker mischen, die Kipferl noch warm vorsichtig darin wälzen.', [4, 5], { origin: 'ai', focus: 'Warm wälzen, damit der Zucker haftet – aber vorsichtig, sie brechen leicht.' }],
      ],
      tips: ['Probier es mit einer Prise Tonkabohne im Teig.', 'In einer Blechdose halten sie sich gut drei Wochen.'],
      ai: {
        fields: ['restTimeMin'],
        source: { type: 'image', originalText: 'Vanillekipferl (Oma)\n250 g Mehl, 100 g Mandeln, Butter, 80 g Zucker\nVerkneten, kalt stellen, Hörnchen formen, backen. In Vanillezucker wälzen.' },
      },
    }),
    build({
      title: 'Zucchini-Puffer mit Kräuterquark',
      description: 'Knusprig außen, saftig innen – schnelles Sommeressen.',
      servings: 4,
      times: [20, 15, 10],
      cats: ['cat-course-2', 'cat-occasion-3'],
      rating: 4,
      cookedDaysAgo: 9,
      ings: [
        [2, '', 'Zucchini'],
        [1, '', 'Ei'],
        [4, 'EL', 'Mehl'],
        [50, 'g', 'Parmesan', { note: 'gerieben' }],
        [250, 'g', 'Quark'],
        [1, 'Bund', 'Schnittlauch'],
        [3, 'EL', 'Rapsöl'],
      ],
      steps: [
        ['Zucchini grob raspeln, leicht salzen und 10 Minuten ziehen lassen. Dann kräftig ausdrücken.', [0]],
        ['Mit Ei, Mehl und Parmesan verrühren.', [1, 2, 3]],
        ['Öl in einer Pfanne erhitzen und kleine Puffer 3 Minuten pro Seite goldbraun braten.', [6]],
        ['Quark mit gehacktem Schnittlauch, Salz und Pfeffer verrühren und zu den Puffern servieren.', [4, 5]],
      ],
    }),
    build({
      title: 'Ofengemüse vom Blech',
      servings: 4,
      times: [15, 35, null],
      cats: ['cat-course-3', 'cat-occasion-4'],
      favorite: true,
      ings: [
        [500, 'g', 'Kartoffeln'],
        [1, '', 'Zucchini'],
        [2, '', 'Paprika'],
        [1, '', 'rote Zwiebel'],
        [3, 'EL', 'Olivenöl'],
        [1, 'TL', 'Rosmarin'],
      ],
      steps: [
        ['Ofen auf 200 °C vorheizen. Kartoffeln, Zucchini, Paprika und Zwiebel in mundgerechte Stücke schneiden.', [0, 1, 2, 3]],
        ['Mit Olivenöl, Rosmarin, Salz und Pfeffer mischen und auf einem Blech verteilen.', [4, 5]],
        ['35 Minuten rösten, nach der Hälfte einmal wenden.', []],
      ],
    }),
    build({
      title: 'Erdbeer-Limonade',
      description: 'Frisch, fruchtig und kaum gesüßt.',
      servings: 6,
      servingsUnit: 'Gläser',
      times: [10, null, null],
      cats: ['cat-course-6', 'cat-occasion-3', 'cat-occasion-5'],
      rating: 5,
      ings: [
        [300, 'g', 'Erdbeeren'],
        [2, '', 'Limetten'],
        [2, 'EL', 'Honig'],
        [1, 'l', 'Sprudelwasser'],
        [null, '', 'Minze', { note: 'zum Garnieren' }],
      ],
      steps: [
        ['Erdbeeren mit Limettensaft und Honig fein pürieren.', [0, 1, 2]],
        ['Mit eiskaltem Sprudelwasser auffüllen und mit Minze servieren.', [3, 4]],
      ],
    }),
    build({
      title: 'Kaiserschmarrn',
      description: 'Fluffig, karamellisiert, mit Puderzucker – wie auf der Hütte.',
      servings: 2,
      times: [10, 12, null],
      cats: ['cat-course-4'],
      ings: [
        [4, '', 'Eier'],
        [250, 'ml', 'Milch'],
        [125, 'g', 'Mehl'],
        [1, 'EL', 'Zucker'],
        [30, 'g', 'Butter'],
        [2, 'EL', 'Puderzucker'],
      ],
      steps: [
        ['Eier trennen. Eigelb mit Milch, Mehl und Zucker glatt rühren und 10 Minuten stehen lassen.', [1, 2, 3]],
        ['Eiweiß steif schlagen und vorsichtig unterheben.', []],
        ['Butter in einer großen Pfanne schmelzen, Teig hineingeben und bei mittlerer Hitze 4 Minuten backen.', [4]],
        ['Wenden, mit zwei Gabeln in Stücke reißen und weitere 3 Minuten braten. Mit Puderzucker bestäuben.', [5]],
      ],
    }),
  ]
  // umgekehrt speichern, damit das erste Rezept in der Sammlung oben steht
  for (const r of [...recipes].reverse()) await repos.recipes.save({ ...r, createdAt: new Date(Date.now() - recipes.indexOf(r) * 60000).toISOString() })
  // eine angefangene Einkaufsliste
  const items = mergeIntoList([], [...entriesFromRecipe(recipes[1], 1), { name: 'Milch', quantity: 1, unit: 'l' }, { name: 'Brot', quantity: null, unit: '' }])
  items[1].checked = true
  await repos.shopping.saveMany(items)
}
