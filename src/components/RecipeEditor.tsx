import { useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Link2, Plus, Timer, Trash2, X } from 'lucide-react'
import type { Ingredient, Recipe, Step } from '@/domain/types'
import { emptyIngredient, emptyStep } from '@/domain/recipe'
import { COMMON_UNITS, formatIngredientAmount, parseQuantity, quantityToInput } from '@/lib/quantity'
import { detectTimers, formatTimerRange } from '@/lib/timers'
import { matchIngredients } from '@/lib/ingredientMatch'
import { AiBadge, Button, Card, Chip, IconButton, Label, SectionTitle, Stepper, TextInput, cx } from './ui'
import { AutoTextArea } from './AutoTextArea'
import { CoverPicker } from './CoverPicker'
import { CategoryPicker } from './RecipeMeta'
import { useCategories } from '@/hooks/data'
import type { ReactNode } from 'react'

interface Props {
  value: Recipe
  onChange: (r: Recipe) => void
  showErrors?: boolean
  /** z. B. Button "KI-Illustration" neben dem Foto-Upload */
  coverExtra?: ReactNode
}

function move<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length) return arr
  const copy = arr.slice()
  const [x] = copy.splice(from, 1)
  copy.splice(to, 0, x)
  return copy
}

const isAiField = (r: Recipe, f: string) => r.ai?.aiFields?.includes(f) ?? false

export function RecipeEditor({ value: r, onChange, showErrors, coverExtra }: Props) {
  const categories = useCategories() ?? []
  const set = (patch: Partial<Recipe>) => {
    // Bearbeitet die Nutzerin ein von der KI ergänztes Feld, entfällt die Markierung
    const touched = Object.keys(patch)
    const aiFields = r.ai?.aiFields?.filter((f) => !touched.includes(f))
    onChange({ ...r, ...patch, ...(r.ai ? { ai: { ...r.ai, aiFields } } : {}) })
  }

  return (
    <div className="space-y-6">
      <Card className="space-y-5 p-5">
        <div>
          <Label htmlFor="title">Titel</Label>
          <TextInput
            id="title"
            value={r.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="z. B. Omas Apfelkuchen"
            className={cx('font-serif text-xl font-semibold', showErrors && !r.title.trim() && 'border-danger')}
            autoComplete="off"
            ai={isAiField(r, 'title')}
          />
          {showErrors && !r.title.trim() && <p className="mt-1.5 text-sm text-danger">Bitte gib dem Rezept einen Titel.</p>}
        </div>
        <div>
          <Label htmlFor="desc" hint="optional">
            Kurzbeschreibung
          </Label>
          <AutoTextArea
            id="desc"
            minRows={1}
            value={r.description ?? ''}
            onChange={(e) => set({ description: e.target.value })}
            placeholder="Saftig, schnell gemacht, perfekt zum Kaffee…"
            ai={isAiField(r, 'description')}
          />
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div>
            <Label>
              Menge {isAiField(r, 'servings') && <AiBadge />}
            </Label>
            <Stepper label="Portionen" value={r.servings} onChange={(servings) => set({ servings })} />
          </div>
          <div className="min-w-32 flex-1">
            <Label htmlFor="sunit">Einheit</Label>
            <TextInput
              id="sunit"
              list="servings-units"
              value={r.servingsUnit ?? ''}
              onChange={(e) => set({ servingsUnit: e.target.value })}
              placeholder="Portionen"
            />
            <datalist id="servings-units">
              {['Portionen', 'Stück', 'Personen', 'Blech', 'Glas', 'Laib'].map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {(
            [
              ['prepTimeMin', 'Vorbereitung'],
              ['cookTimeMin', 'Koch-/Backzeit'],
              ['restTimeMin', 'Ruhezeit'],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <Label htmlFor={key}>
                <span className="flex items-center gap-1">
                  {label} {isAiField(r, key) && <AiBadge />}
                </span>
              </Label>
              <div className="relative">
                <TextInput
                  id={key}
                  inputMode="numeric"
                  value={r[key] ?? ''}
                  onChange={(e) => {
                    const n = parseInt(e.target.value.replace(/\D/g, ''), 10)
                    set({ [key]: Number.isFinite(n) ? n : null })
                  }}
                  className="pr-11"
                  placeholder="–"
                  ai={isAiField(r, key)}
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-ink-faint">Min.</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-6 p-5">
        <div>
          <Label>Titelbild</Label>
          <CoverPicker
            imageId={r.coverImageId}
            title={r.title}
            extra={coverExtra}
            onChange={(coverImageId, coverSource) => set({ coverImageId, coverSource })}
          />
        </div>
        <div>
          <Label hint={r.ai?.suggestedCategoryIds?.length ? '✦ = Vorschlag der KI' : undefined}>Kategorien</Label>
          <CategoryPicker
            categories={categories}
            selected={r.categoryIds}
            suggested={r.ai?.suggestedCategoryIds}
            onToggle={(id) =>
              set({ categoryIds: r.categoryIds.includes(id) ? r.categoryIds.filter((c) => c !== id) : [...r.categoryIds, id] })
            }
          />
        </div>
      </Card>

      <IngredientsEditor recipe={r} onChange={(ingredients) => set({ ingredients })} />
      <StepsEditor recipe={r} onChange={(steps) => set({ steps })} />

      <Card className="p-5">
        <Label htmlFor="notes" hint="optional">
          Notizen
        </Label>
        <AutoTextArea
          id="notes"
          minRows={3}
          value={r.notes ?? ''}
          onChange={(e) => set({ notes: e.target.value })}
          placeholder="Variationen, Herkunft, was beim letzten Mal gut lief…"
        />
      </Card>
    </div>
  )
}

/* ── Zutaten ─────────────────────────────────────────────── */

function IngredientsEditor({ recipe, onChange }: { recipe: Recipe; onChange: (i: Ingredient[]) => void }) {
  const items = recipe.ingredients
  // Roh-Eingabe der Mengen, damit "1/2" oder "1," beim Tippen erhalten bleibt
  const [rawQty, setRawQty] = useState<Record<string, string>>({})
  const nameRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const focusNext = useRef<string | null>(null)

  const update = (id: string, patch: Partial<Ingredient>) =>
    onChange(
      items.map((i) => {
        if (i.id !== id) return i
        const touched = Object.keys(patch) as Ingredient['aiFields']
        const aiFields = i.aiFields?.filter((f) => !touched?.includes(f))
        return { ...i, ...patch, aiFields, origin: i.origin === 'ai' && !aiFields?.length ? 'user' : i.origin }
      }),
    )

  const add = (afterIndex = items.length - 1) => {
    const ing = emptyIngredient()
    const prev = items[afterIndex]
    if (prev?.group) ing.group = prev.group
    const copy = items.slice()
    copy.splice(afterIndex + 1, 0, ing)
    focusNext.current = ing.id
    onChange(copy)
  }

  return (
    <section>
      <SectionTitle>Zutaten</SectionTitle>
      <Card className="divide-y divide-line">
        {items.map((ing, idx) => {
          const raw = rawQty[ing.id] ?? quantityToInput(ing.quantity, ing.quantityMax)
          const ai = (f: NonNullable<Ingredient['aiFields']>[number]) => ing.aiFields?.includes(f) ?? false
          return (
            <div key={ing.id} className="flex items-center gap-1.5 px-2 py-2 sm:gap-2 sm:px-3">
              <TextInput
                aria-label="Menge"
                inputMode="decimal"
                value={raw}
                placeholder="Menge"
                className="w-16 shrink-0 px-2 text-right tabular-nums sm:w-20"
                ai={ai('quantity')}
                onChange={(e) => {
                  setRawQty((m) => ({ ...m, [ing.id]: e.target.value }))
                  const { quantity, quantityMax } = parseQuantity(e.target.value)
                  update(ing.id, { quantity, quantityMax })
                }}
                onBlur={() => setRawQty(({ [ing.id]: _, ...rest }) => rest)}
              />
              <TextInput
                aria-label="Zutat-Einheit"
                list="units"
                value={ing.unit}
                placeholder="Einheit"
                className="w-[4.5rem] shrink-0 px-2 sm:w-24"
                ai={ai('unit')}
                onChange={(e) => update(ing.id, { unit: e.target.value })}
              />
              <TextInput
                aria-label="Zutat"
                ref={(el) => {
                  nameRefs.current[ing.id] = el
                  if (el && focusNext.current === ing.id) {
                    el.focus()
                    focusNext.current = null
                  }
                }}
                value={ing.name}
                placeholder="Zutat"
                className="min-w-0 flex-1 px-2.5"
                ai={ai('name') || (ing.origin === 'ai' && !ing.aiFields?.length)}
                onChange={(e) => update(ing.id, { name: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    add(idx)
                  }
                }}
              />
              <IconButton
                label="Zutat entfernen"
                className="size-9"
                onClick={() => onChange(items.length > 1 ? items.filter((i) => i.id !== ing.id) : [emptyIngredient()])}
              >
                <X size={18} />
              </IconButton>
            </div>
          )
        })}
        <div className="p-2">
          <Button variant="ghost" icon={<Plus size={20} />} onClick={() => add()} className="w-full">
            Zutat hinzufügen
          </Button>
        </div>
      </Card>
      <datalist id="units">
        {COMMON_UNITS.map((u) => (
          <option key={u} value={u} />
        ))}
      </datalist>
      <p className="mt-2 px-1 text-sm text-ink-faint">Mengen wie „1/2“, „1,5“ oder „2–3“ sind möglich. Enter springt zur nächsten Zeile.</p>
    </section>
  )
}

/* ── Schritte ────────────────────────────────────────────── */

function StepsEditor({ recipe, onChange }: { recipe: Recipe; onChange: (s: Step[]) => void }) {
  const steps = recipe.steps
  const update = (id: string, patch: Partial<Step>) => onChange(steps.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  const add = () => onChange([...steps, emptyStep()])

  return (
    <section>
      <SectionTitle>Zubereitung</SectionTitle>
      <ol className="space-y-4">
        {steps.map((step, idx) => (
          <StepRow
            key={step.id}
            step={step}
            index={idx}
            count={steps.length}
            ingredients={recipe.ingredients.filter((i) => i.name.trim())}
            onChange={(patch) => update(step.id, patch)}
            onMove={(dir) => onChange(move(steps, idx, idx + dir))}
            onRemove={() => onChange(steps.length > 1 ? steps.filter((s) => s.id !== step.id) : [emptyStep()])}
          />
        ))}
      </ol>
      <Button variant="secondary" icon={<Plus size={20} />} onClick={add} className="mt-4 w-full">
        Schritt hinzufügen
      </Button>
    </section>
  )
}

function StepRow({
  step,
  index,
  count,
  ingredients,
  onChange,
  onMove,
  onRemove,
}: {
  step: Step
  index: number
  count: number
  ingredients: Ingredient[]
  onChange: (patch: Partial<Step>) => void
  onMove: (dir: -1 | 1) => void
  onRemove: () => void
}) {
  const [linking, setLinking] = useState(false)
  const timers = useMemo(() => (step.timersFromAi ? step.timers : detectTimers(step.text)), [step.text, step.timers, step.timersFromAi])
  const linked = ingredients.filter((i) => step.ingredientIds.includes(i.id))

  const toggle = (id: string) =>
    onChange({
      ingredientIds: step.ingredientIds.includes(id) ? step.ingredientIds.filter((x) => x !== id) : [...step.ingredientIds, id],
    })

  return (
    <li>
      <Card className="p-4">
        <div className="mb-2 flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-full bg-accent-soft font-serif text-lg font-semibold text-accent">
            {index + 1}
          </span>
          {step.origin === 'ai' && <AiBadge />}
          <div className="ml-auto flex">
            <IconButton label="Nach oben" className="size-10" disabled={index === 0} onClick={() => onMove(-1)}>
              <ArrowUp size={18} />
            </IconButton>
            <IconButton label="Nach unten" className="size-10" disabled={index === count - 1} onClick={() => onMove(1)}>
              <ArrowDown size={18} />
            </IconButton>
            <IconButton label="Schritt löschen" className="size-10" onClick={onRemove}>
              <Trash2 size={18} />
            </IconButton>
          </div>
        </div>
        <AutoTextArea
          aria-label={`Schritt ${index + 1}`}
          value={step.text}
          minRows={2}
          placeholder="Was ist zu tun? z. B. „Butter und Zucker 5 Min. cremig rühren.“"
          onChange={(e) => onChange({ text: e.target.value, origin: step.origin === 'ai' ? 'user' : step.origin, timersFromAi: false })}
          onBlur={() => {
            if (step.ingredientIds.length === 0 && step.text.trim()) {
              const ids = matchIngredients(step.text, ingredients)
              if (ids.length) onChange({ ingredientIds: ids })
            }
          }}
        />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {timers.map((t) => (
            <span key={t.id} className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-3 py-1 text-sm text-ink-soft">
              <Timer size={14} /> {t.label} · {formatTimerRange(t)}
            </span>
          ))}
          {linked.map((i) => (
            <span key={i.id} className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-1 text-sm text-accent">
              {[formatIngredientAmount(i), i.name].filter(Boolean).join(' ')}
            </span>
          ))}
          {ingredients.length > 0 && (
            <button
              type="button"
              onClick={() => setLinking((v) => !v)}
              className="inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-sm font-medium text-ink-soft underline-offset-4 hover:underline"
            >
              <Link2 size={15} /> {linking ? 'Fertig' : 'Zutaten zuordnen'}
            </button>
          )}
        </div>

        {linking && (
          <div className="mt-3 flex flex-wrap gap-2 rounded-2xl bg-bg p-3">
            {ingredients.map((i) => (
              <Chip key={i.id} active={step.ingredientIds.includes(i.id)} onClick={() => toggle(i.id)}>
                {i.name}
              </Chip>
            ))}
          </div>
        )}
      </Card>
    </li>
  )
}
