import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Camera, ImagePlus, Sparkles, X } from 'lucide-react'
import { repos } from '@/data'
import { recipeFromImages } from '@/ai'
import { resizeImage } from '@/lib/image'
import { useAiImport } from '@/hooks/useAiImport'
import { useSettings } from '@/hooks/data'
import { AiWorking, ErrorNote } from '@/components/AiWorking'
import { PageHeader } from '@/components/Layout'
import { Button, Card, IconButton, Label, TextArea } from '@/components/ui'

interface Picked {
  id: string
  file: File
  url: string
}

export function PhotoImportPage() {
  const settings = useSettings()
  const [images, setImages] = useState<Picked[]>([])
  const [note, setNote] = useState('')
  const gallery = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const { run, busy, error, cancel } = useAiImport()

  useEffect(() => () => images.forEach((i) => URL.revokeObjectURL(i.url)), []) // eslint-disable-line react-hooks/exhaustive-deps

  const add = (files: FileList | null) => {
    if (!files) return
    const next = [...files].filter((f) => f.type.startsWith('image/')).map((file) => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) }))
    setImages((x) => [...x, ...next].slice(0, 12))
  }
  const move = (idx: number, dir: -1 | 1) =>
    setImages((x) => {
      const j = idx + dir
      if (j < 0 || j >= x.length) return x
      const c = x.slice()
      ;[c[idx], c[j]] = [c[j], c[idx]]
      return c
    })

  const start = async () => {
    // Originale (verkleinert) sichern, damit sie beim Rezept erhalten bleiben
    const originalImageIds: string[] = []
    for (const img of images) {
      const { blob, width, height } = await resizeImage(img.file, 2000, 0.85)
      originalImageIds.push(await repos.images.put(blob, 'source', { width, height }))
    }
    const r = await run((ctx) => recipeFromImages(images.map((i) => i.file), note, ctx), { type: 'image', originalImageIds })
    if (!r) for (const id of originalImageIds) await repos.images.remove(id)
  }

  if (busy) return <AiWorking onCancel={cancel} />

  return (
    <>
      <PageHeader
        title="Foto & Screenshot"
        subtitle="Ein oder mehrere Bilder eines Rezepts – die KI fügt sie zusammen."
        action={
          <Link to="/add" aria-label="Zurück" className="mb-1 flex size-12 items-center justify-center rounded-full text-ink-soft hover:bg-surface-2">
            <ArrowLeft size={22} />
          </Link>
        }
      />
      <div className="mx-auto max-w-2xl space-y-5 px-5 pb-8">
        {!settings.claudeApiKey && (
          <ErrorNote
            message="Für die Bilderkennung brauchst du einen Claude API-Key."
            action={
              <Link to="/settings" className="font-semibold underline underline-offset-4">
                Zu den Einstellungen
              </Link>
            }
          />
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => camera.current?.click()}
            className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] bg-surface font-medium shadow-soft transition active:scale-[0.98]"
          >
            <Camera size={28} className="text-accent" /> Foto aufnehmen
          </button>
          <button
            onClick={() => gallery.current?.click()}
            className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] bg-surface font-medium shadow-soft transition active:scale-[0.98]"
          >
            <ImagePlus size={28} className="text-accent" /> Aus Galerie
          </button>
        </div>
        <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => add(e.target.files)} />
        <input ref={gallery} type="file" accept="image/*" multiple className="hidden" onChange={(e) => add(e.target.files)} />

        {images.length > 0 && (
          <Card className="p-4">
            <p className="mb-3 text-sm font-medium text-ink-soft">
              {images.length} {images.length === 1 ? 'Bild' : 'Bilder'} · Reihenfolge = Lesereihenfolge
            </p>
            <ul className="grid grid-cols-3 gap-3">
              {images.map((img, i) => (
                <li key={img.id} className="relative overflow-hidden rounded-xl bg-surface-2">
                  <img src={img.url} alt={`Bild ${i + 1}`} className="aspect-[3/4] w-full object-cover" />
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-surface/90 px-2 text-sm font-semibold">{i + 1}</span>
                  <IconButton label="Bild entfernen" className="absolute top-1 right-1 size-8 bg-surface/90" onClick={() => setImages((x) => x.filter((y) => y.id !== img.id))}>
                    <X size={16} />
                  </IconButton>
                  <div className="absolute inset-x-0 bottom-0 flex justify-between p-1">
                    <IconButton label="Nach vorne" className="size-8 bg-surface/90" disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowLeft size={15} />
                    </IconButton>
                    <IconButton label="Nach hinten" className="size-8 bg-surface/90" disabled={i === images.length - 1} onClick={() => move(i, 1)}>
                      <ArrowRight size={15} />
                    </IconButton>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <div>
          <Label htmlFor="note" hint="optional">
            Hinweis an die KI
          </Label>
          <TextArea id="note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="z. B. „Nur das Rezept auf der linken Seite“ oder „Omas Schrift: 1 T. = 1 Tasse“" />
        </div>

        {error && <ErrorNote message={error.message} action={error.kind === 'no-key' || error.kind === 'auth' ? <Link to="/settings" className="font-semibold underline underline-offset-4">Zu den Einstellungen</Link> : undefined} />}

        <Button onClick={start} disabled={!images.length || !settings.claudeApiKey} icon={<Sparkles size={20} />} className="w-full">
          Rezept erkennen
        </Button>
      </div>
    </>
  )
}
