import { FileText } from 'lucide-react'
import type { Recipe } from '@/domain/types'
import { formatIngredientAmount } from '@/lib/quantity'
import { useImageUrl } from './CoverArt'

function SourceImage({ id, index }: { id: string; index: number }) {
  const url = useImageUrl(id)
  if (!url) return <div className="aspect-[3/4] rounded-xl bg-surface-2" />
  return (
    <a href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl">
      <img src={url} alt={`Originalbild ${index + 1}`} className="aspect-[3/4] w-full object-cover" />
    </a>
  )
}

/** Das unveränderte Original: Bilder, Abschrift/Diktat oder Fassung vor der KI-Überarbeitung */
export function OriginalSource({ recipe }: { recipe: Recipe }) {
  const { source } = recipe
  const hasAny = source.originalImageIds?.length || source.originalText || source.originalRecipe
  if (!hasAny) return null
  return (
    <details className="group rounded-[var(--radius-card)] border-[1.5px] border-dashed border-line bg-surface/60">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 px-4 font-medium text-ink-soft">
        <FileText size={18} />
        Original anzeigen
        <span className="ml-auto text-sm text-ink-faint group-open:hidden">
          {source.type === 'image' ? 'Fotos' : source.type === 'dictation' ? 'Diktat' : 'vor der Überarbeitung'}
        </span>
      </summary>
      <div className="space-y-4 px-4 pb-4">
        {!!source.originalImageIds?.length && (
          <div className="grid grid-cols-3 gap-2">
            {source.originalImageIds.map((id, i) => (
              <SourceImage key={id} id={id} index={i} />
            ))}
          </div>
        )}
        {source.originalText && (
          <p className="rounded-xl bg-surface-2 p-3 text-sm leading-relaxed whitespace-pre-line text-ink-soft">{source.originalText}</p>
        )}
        {source.originalRecipe && (
          <div className="rounded-xl bg-surface-2 p-3 text-sm text-ink-soft">
            <p className="font-semibold text-ink">{source.originalRecipe.title}</p>
            <ul className="mt-2 list-disc pl-5">
              {source.originalRecipe.ingredients.map((i) => (
                <li key={i.id}>{[formatIngredientAmount(i), i.name].filter(Boolean).join(' ')}</li>
              ))}
            </ul>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              {source.originalRecipe.steps.map((s) => (
                <li key={s.id}>{s.text}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </details>
  )
}
