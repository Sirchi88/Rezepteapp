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

// [Verlauf hell, Verlauf dunkel, Linien/Initiale] – Zitrone, Lavendel, Nacht
const PALETTES = [
  ['#fff6b8', '#ffe14d', '#15131c'],
  ['#f1ecfe', '#c9bcf6', '#4b3ba8'],
  ['#fff8cf', '#e6ddfb', '#5a48c4'],
  ['#2b2738', '#15131c', '#ffe14d'],
  ['#fffbe3', '#f3e27a', '#6e5bcf'],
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
      <span className="relative font-serif text-5xl font-semibold" style={{ color: p[2] }}>
        {initial}
      </span>
    </div>
  )
}
