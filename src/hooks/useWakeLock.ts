import { useEffect, useState } from 'react'

interface WakeLockSentinelLike extends EventTarget {
  released: boolean
  release(): Promise<void>
}

/**
 * Hält den Bildschirm an, solange `active` true ist. Der Browser gibt den
 * Wake Lock frei, wenn die App in den Hintergrund geht – beim Zurückkehren
 * (visibilitychange) wird er neu angefordert.
 */
export function useWakeLock(active = true) {
  const [locked, setLocked] = useState(false)
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator

  useEffect(() => {
    if (!active || !supported) return
    let sentinel: WakeLockSentinelLike | null = null
    let cancelled = false

    const request = async () => {
      if (document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return
      try {
        sentinel = await (navigator as unknown as { wakeLock: { request(t: 'screen'): Promise<WakeLockSentinelLike> } }).wakeLock.request('screen')
        if (cancelled) {
          sentinel.release()
          return
        }
        setLocked(true)
        sentinel.addEventListener('release', () => setLocked(false))
      } catch {
        setLocked(false) // z. B. Energiesparmodus – kein Fehler für die Nutzerin
      }
    }
    const onVisible = () => document.visibilityState === 'visible' && request()

    request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      sentinel?.release().catch(() => {})
      setLocked(false)
    }
  }, [active, supported])

  return { supported, locked }
}
