import { Link } from 'react-router-dom'
import { Clock, Star } from 'lucide-react'
import type { Recipe } from '@/domain/types'
import { totalTime } from '@/domain/recipe'
import { formatMinutes } from '@/lib/timers'
import { repos } from '@/data'
import { CoverArt } from './CoverArt'
import { FavoriteButton } from './RecipeMeta'

export function RecipeCard({ recipe, matched }: { recipe: Recipe; matched?: string[] }) {
  const total = totalTime(recipe)
  return (
    <Link
      to={`/recipe/${recipe.id}`}
      className="group relative block overflow-hidden rounded-[var(--radius-card)] bg-surface shadow-soft transition hover:shadow-lift active:scale-[0.99]"
    >
      <CoverArt imageId={recipe.coverImageId} title={recipe.title} className="aspect-[4/3] w-full" />
      <FavoriteButton
        active={recipe.favorite}
        onToggle={() => repos.recipes.update(recipe.id, { favorite: !recipe.favorite })}
        className="absolute top-1.5 right-1.5 size-11 bg-surface/80 backdrop-blur"
      />
      <div className="p-3.5">
        <h3 className="line-clamp-2 text-[1.05rem] leading-snug font-semibold">{recipe.title}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-ink-soft">
          {total > 0 && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Clock size={14} /> {formatMinutes(total)}
            </span>
          )}
          {recipe.rating > 0 && (
            <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
              <Star size={14} className="fill-star text-star" /> {recipe.rating}
            </span>
          )}
        </p>
        {matched && matched.length > 0 && (
          <p className="mt-1.5 line-clamp-1 text-sm text-accent">mit {matched.join(', ')}</p>
        )}
      </div>
    </Link>
  )
}
