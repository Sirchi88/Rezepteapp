import { Link } from 'react-router-dom'
import { BookOpen, Plus } from 'lucide-react'
import { useRecipes } from '@/hooks/data'
import { PageHeader } from '@/components/Layout'
import { RecipeCard } from '@/components/RecipeCard'
import { EmptyState } from '@/components/ui'

export function CollectionPage() {
  const recipes = useRecipes()
  return (
    <>
      <PageHeader
        title="Meine Rezepte"
        subtitle={recipes?.length ? `${recipes.length} ${recipes.length === 1 ? 'Rezept' : 'Rezepte'} in deiner Sammlung` : undefined}
      />
      <div className="mx-auto max-w-2xl px-5">
        {recipes && recipes.length === 0 && (
          <EmptyState icon={<BookOpen size={34} />} title="Noch leer hier">
            <p className="mb-6">Leg dein erstes Rezept an – abtippen, fotografieren oder einfach erzählen.</p>
            <Link
              to="/add"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 font-medium text-accent-ink shadow-soft"
            >
              <Plus size={20} /> Rezept hinzufügen
            </Link>
          </EmptyState>
        )}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {recipes?.map((r) => <RecipeCard key={r.id} recipe={r} />)}
        </div>
      </div>
    </>
  )
}
