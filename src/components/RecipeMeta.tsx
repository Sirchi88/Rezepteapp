import { Heart, Star } from 'lucide-react'
import type { Category, CategoryGroup } from '@/domain/types'
import { CATEGORY_GROUP_LABEL } from '@/data/defaults'
import { Chip, cx } from './ui'

export function FavoriteButton({ active, onToggle, className }: { active: boolean; onToggle: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? 'Aus Favoriten entfernen' : 'Als Favorit merken'}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onToggle()
      }}
      className={cx('inline-flex items-center justify-center rounded-full transition active:scale-90', !/\bsize-/.test(className ?? '') && 'size-12', className)}
    >
      <Heart size={22} className={cx('transition', active ? 'fill-accent text-accent' : 'text-ink-soft')} />
    </button>
  )
}

export function StarRating({ value, onChange, size = 26 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  if (!onChange) {
    return (
      <span className="inline-flex items-center gap-0.5" aria-label={`${value} von 5 Sternen`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} size={size} className={n <= value ? 'fill-star text-star' : 'text-line'} />
        ))}
      </span>
    )
  }
  return (
    <div role="radiogroup" aria-label="Bewertung" className="inline-flex items-center">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} ${n === 1 ? 'Stern' : 'Sterne'}`}
          onClick={() => onChange(value === n ? 0 : n)}
          className="inline-flex size-11 items-center justify-center rounded-full transition active:scale-90"
        >
          <Star size={size} className={cx('transition', n <= value ? 'fill-star text-star' : 'text-line')} />
        </button>
      ))}
    </div>
  )
}

/** Kategorien gruppiert als Chips zum An-/Abwählen */
export function CategoryPicker({
  categories,
  selected,
  onToggle,
  suggested = [],
}: {
  categories: Category[]
  selected: string[]
  onToggle: (id: string) => void
  suggested?: string[]
}) {
  const groups = (['course', 'occasion', 'custom'] as CategoryGroup[])
    .map((g) => ({ g, items: categories.filter((c) => c.group === g) }))
    .filter((x) => x.items.length)
  return (
    <div className="space-y-4">
      {groups.map(({ g, items }) => (
        <div key={g}>
          <p className="mb-2 text-sm font-medium text-ink-soft">{CATEGORY_GROUP_LABEL[g]}</p>
          <div className="flex flex-wrap gap-2">
            {items.map((c) => (
              <Chip
                key={c.id}
                active={selected.includes(c.id)}
                onClick={() => onToggle(c.id)}
                className={cx(suggested.includes(c.id) && !selected.includes(c.id) && 'border-dashed border-ai text-ai')}
              >
                {c.name}
                {suggested.includes(c.id) && <span aria-label="KI-Vorschlag">✦</span>}
              </Chip>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function formatRelativeDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  const days = Math.floor((Date.now() - d.getTime()) / 86400000)
  if (days <= 0) return 'heute'
  if (days === 1) return 'gestern'
  if (days < 7) return `vor ${days} Tagen`
  if (days < 30) return `vor ${Math.round(days / 7)} ${Math.round(days / 7) === 1 ? 'Woche' : 'Wochen'}`
  return d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })
}
