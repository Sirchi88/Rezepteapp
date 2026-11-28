import { useRef, useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { repos } from '@/data'
import { resizeImage } from '@/lib/image'
import { CoverArt } from './CoverArt'
import { Button } from './ui'

export function CoverPicker({
  imageId,
  title,
  onChange,
  extra,
}: {
  imageId?: string | null
  title: string
  onChange: (id: string | null, source: 'photo' | 'ai' | null) => void
  extra?: React.ReactNode
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const pick = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    try {
      const { blob, width, height } = await resizeImage(file, 1600)
      const id = await repos.images.put(blob, 'cover', { width, height })
      onChange(id, 'photo')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div>
      <div className="overflow-hidden rounded-2xl">
        <CoverArt imageId={imageId} title={title || 'Rezept'} className="aspect-[16/9] w-full" />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" icon={<ImagePlus size={19} />} onClick={() => input.current?.click()} disabled={busy}>
          {imageId ? 'Anderes Foto' : 'Eigenes Foto'}
        </Button>
        {extra}
        {imageId && (
          <Button variant="ghost" icon={<Trash2 size={18} />} onClick={() => onChange(null, null)}>
            Entfernen
          </Button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  )
}
