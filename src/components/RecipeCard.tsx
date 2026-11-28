import { Link } from 'react-router-dom'
import { Clock } from 'lucide-react'
import type { Recipe } from '@/domain/types'
import { totalTime } from '@/domain/recipe'
import { formatMinutes } from '@/lib/timers'
import { CoverArt } from './CoverArt'

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const total = totalTime(recipe)
  return (
    <Link
      to={`/recipe/${recipe.id}`}
      className="group block overflow-hidden rounded-[var(--radius-card)] bg-surface shadow-soft transition hover:shadow-lift active:scale-[0.99]"
    >
      <CoverArt imageId={recipe.coverImageId} title={recipe.title} className="aspect-[4/3] w-full" />
      <div className="p-3.5">
        <h3 className="line-clamp-2 text-[1.05rem] leading-snug font-semibold">{recipe.title}</h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-ink-soft">
          {total > 0 && (
            <>
              <Clock size={14} /> {formatMinutes(total)} ·{' '}
            </>
          )}
          {recipe.ingredients.length} Zutaten
        </p>
      </div>
    </Link>
  )
}
