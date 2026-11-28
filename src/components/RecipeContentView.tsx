import { Timer } from 'lucide-react'
import type { Ingredient, Recipe } from '@/domain/types'
import { formatIngredientAmount } from '@/lib/quantity'
import { formatTimerRange } from '@/lib/timers'
import { AiBadge, SectionTitle, cx } from './ui'

/** Zutatenliste – mit Skalierungsfaktor für den Portionsrechner */
export function IngredientList({ ingredients, factor = 1 }: { ingredients: Ingredient[]; factor?: number }) {
  // Nach Gruppen ("Für den Teig") gliedern, Reihenfolge beibehalten
  const groups: { name?: string; items: Ingredient[] }[] = []
  for (const ing of ingredients) {
    const last = groups[groups.length - 1]
    if (last && last.name === ing.group) last.items.push(ing)
    else groups.push({ name: ing.group, items: [ing] })
  }
  return (
    <div className="space-y-4">
      {groups.map((g, gi) => (
        <div key={gi}>
          {g.name && <h3 className="mb-1 text-base font-semibold text-ink-soft">{g.name}</h3>}
          <ul className="divide-y divide-dashed divide-line">
            {g.items.map((ing) => {
              const amount = formatIngredientAmount(ing, factor)
              const aiAmount = ing.aiFields?.some((f) => f === 'quantity' || f === 'unit')
              return (
                <li key={ing.id} className="flex items-baseline gap-4 py-2.5">
                  <span className="w-24 shrink-0 text-right font-semibold tabular-nums">
                    <span className={cx(aiAmount && 'ai-mark')} title={aiAmount ? 'Menge von der KI ergänzt' : undefined}>
                      {amount}
                    </span>
                  </span>
                  <span className="flex-1">
                    <span className={cx(ing.origin === 'ai' && !ing.aiFields?.length && 'ai-mark')} title={ing.origin === 'ai' ? 'Von der KI ergänzt' : undefined}>
                      {ing.name}
                      {ing.note && <span className="text-ink-soft">, {ing.note}</span>}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}

/** Hebt die von der KI ergänzten Satzteile dezent hervor */
export function StepText({ text, aiAdditions }: { text: string; aiAdditions?: string[] }) {
  if (!aiAdditions?.length) return <>{text}</>
  const parts: { t: string; ai: boolean }[] = [{ t: text, ai: false }]
  for (const add of aiAdditions) {
    if (!add) continue
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]
      if (p.ai) continue
      const pos = p.t.indexOf(add)
      if (pos < 0) continue
      parts.splice(i, 1, { t: p.t.slice(0, pos), ai: false }, { t: add, ai: true }, { t: p.t.slice(pos + add.length), ai: false })
      break
    }
  }
  return (
    <>
      {parts.map((p, i) =>
        p.ai ? (
          <span key={i} className="ai-mark" title="Von der KI ergänzt">
            {p.t}
          </span>
        ) : (
          <span key={i}>{p.t}</span>
        ),
      )}
    </>
  )
}

export function SimpleRecipeView({ recipe, factor = 1 }: { recipe: Recipe; factor?: number }) {
  const byId = new Map(recipe.ingredients.map((i) => [i.id, i]))
  return (
    <div className="space-y-10">
      <section>
        <SectionTitle>Zutaten</SectionTitle>
        <IngredientList ingredients={recipe.ingredients} factor={factor} />
      </section>
      <section>
        <SectionTitle>Zubereitung</SectionTitle>
        <ol className="space-y-6">
          {recipe.steps.map((s, idx) => {
            const used = s.ingredientIds.map((id) => byId.get(id)).filter(Boolean) as Ingredient[]
            return (
              <li key={s.id} className="flex gap-4">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft font-serif text-lg font-semibold text-accent">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="leading-relaxed">
                    <StepText text={s.text} aiAdditions={s.aiAdditions} />
                    {s.origin === 'ai' && (
                      <span className="ml-1.5 inline-block align-middle">
                        <AiBadge />
                      </span>
                    )}
                  </p>
                  {(used.length > 0 || s.timers.length > 0) && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {used.map((i) => (
                        <span key={i.id} className="rounded-full bg-surface-2 px-2.5 py-0.5 text-sm text-ink-soft">
                          <span className="font-semibold text-ink">{formatIngredientAmount(i, factor)}</span> {i.name}
                        </span>
                      ))}
                      {s.timers.map((t) => (
                        <span key={t.id} className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-sm text-accent">
                          <Timer size={13} /> {formatTimerRange(t)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </section>
      {recipe.notes?.trim() && (
        <section>
          <SectionTitle>Notizen</SectionTitle>
          <p className="rounded-[var(--radius-card)] bg-surface-2 p-5 leading-relaxed whitespace-pre-line">{recipe.notes}</p>
        </section>
      )}
    </div>
  )
}
