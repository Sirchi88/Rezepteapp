import { useEffect, useState } from 'react'
import { repos } from '@/data'
import { cx } from './ui'

/** Lädt einen Bild-Blob aus dem Repository als Object-URL */
export function useImageUrl(id: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!id) {
      setUrl(null)
      return
    }
    let objectUrl: string | null = null
    let cancelled = false
    repos.images.get(id).then((img) => {
      if (cancelled || !img) return
      objectUrl = URL.createObjectURL(img.blob)
      setUrl(objectUrl)
    })
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [id])
  return url
}

// [Verlauf hell, Verlauf dunkel, Linien/Initiale] – Salbei, Tomate, Elfenbein, Waldgrün, Ocker
const PALETTES = [
  ['#c4d6b8', '#a2bd93', '#3f5636'],
  ['#f6d9d2', '#e9a397', '#a8281f'],
  ['#f7f4ea', '#e3ddca', '#5c5b55'],
  ['#55684b', '#2f3b2a', '#e8efe1'],
  ['#f3e3bf', '#dcbb7c', '#7a5717'],
]
function hash(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

/** Titelbild oder – falls keines vorhanden – ein warmes, generatives Platzhaltermotiv */
export function CoverArt({ imageId, title, className }: { imageId?: string | null; title: string; className?: string }) {
  const url = useImageUrl(imageId)
  if (url) return <img src={url} alt="" className={cx('object-cover', className)} />
  const p = PALETTES[hash(title) % PALETTES.length]
  const initial = title.trim().charAt(0).toUpperCase() || '·'
  return (
    <div
      aria-hidden
      className={cx('relative flex items-center justify-center overflow-hidden', className)}
      style={{ background: `radial-gradient(circle at 30% 25%, ${p[0]}, ${p[1]})` }}
    >
      <svg className="absolute inset-0 size-full opacity-25" viewBox="0 0 100 100" preserveAspectRatio="none">
        <circle cx="82" cy="18" r="26" fill="none" stroke={p[2]} strokeWidth="0.6" />
        <circle cx="82" cy="18" r="18" fill="none" stroke={p[2]} strokeWidth="0.4" />
        <path d="M0 78 Q 25 68 50 80 T 100 76" fill="none" stroke={p[2]} strokeWidth="0.6" />
      </svg>
      <span className="relative font-serif text-6xl" style={{ color: p[2] }}>
        {initial}
      </span>
    </div>
  )
}
