import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import type { Recipe } from '@/domain/types'
import { totalTime } from '@/domain/recipe'
import { formatMinutes } from '@/lib/timers'
import { repos } from '@/data'
import { CoverArt } from './CoverArt'
import { FavoriteButton } from './RecipeMeta'

export function RecipeCard({ recipe, matched }: { recipe: Recipe; matched?: string[] }) {
  const total = totalTime(recipe)
  return (
    <Link to={`/recipe/${recipe.id}`} className="group relative block transition active:scale-[0.99]">
      <div className="relative overflow-hidden rounded-[var(--radius-card)] shadow-soft">
        <CoverArt imageId={recipe.coverImageId} title={recipe.title} className="aspect-[4/3] w-full transition duration-300 group-hover:scale-[1.03]" />
        {recipe.rating === 5 && (
          <span className="absolute top-2 left-2 rounded-full bg-primary px-2.5 py-0.5 text-[0.7rem] font-semibold text-primary-ink">Lieblingsrezept</span>
        )}
        <FavoriteButton
          active={recipe.favorite}
          onToggle={() => repos.recipes.update(recipe.id, { favorite: !recipe.favorite })}
          className="absolute top-1.5 right-1.5 size-10 bg-surface/85 backdrop-blur"
        />
      </div>
      {/* Speisekarten-Stil: Titel, darunter Zeit (wie ein Preis) und Zutaten */}
      <h3 className="mt-2.5 line-clamp-2 text-[1rem] leading-snug font-semibold">{recipe.title}</h3>
      <p className="mt-0.5 line-clamp-1 text-[0.8rem] text-ink-soft">
        {total > 0 && <span className="mr-1 font-semibold whitespace-nowrap text-ink tabular-nums">{formatMinutes(total)} ·</span>}
        {matched && matched.length > 0 ? (
          <span className="text-accent">mit {matched.join(', ')}</span>
        ) : (
          recipe.ingredients
            .slice(0, 3)
            .map((i) => i.name)
            .join(', ')
        )}
        {recipe.rating > 0 && recipe.rating < 5 && (
          <span className="ml-1 inline-flex items-center gap-0.5 whitespace-nowrap">
            · <Star size={11} className="fill-star text-star" /> {recipe.rating}
          </span>
        )}
      </p>
    </Link>
  )
}
