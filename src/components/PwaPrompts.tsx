import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { RefreshCw, WifiOff, X } from 'lucide-react'
import { Button, IconButton, cx } from './ui'

/** Hinweise des Service Workers: neue Version verfügbar / offline bereit */
export function PwaPrompts() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // stündlich nach Updates schauen, solange die App offen ist
      if (registration) setInterval(() => registration.update().catch(() => {}), 60 * 60 * 1000)
    },
  })

  // Der Offline-Hinweis ist nur eine Info – nach kurzer Zeit wieder ausblenden
  useEffect(() => {
    if (!offlineReady) return
    const t = setTimeout(() => setOfflineReady(false), 4000)
    return () => clearTimeout(t)
  }, [offlineReady, setOfflineReady])
  const { pathname } = useLocation()
  const hasNav = !/^\/recipe\/(new|review|[^/]+\/(edit|cook))/.test(pathname)

  if (!needRefresh && !offlineReady) return null
  return (
    <div
      role="status"
      className={cx(
        'pointer-events-none fixed inset-x-0 z-50 flex justify-center px-3',
        hasNav ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))]' : 'bottom-[calc(0.75rem+env(safe-area-inset-bottom))]',
      )}
    >
      <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-ink py-2 pr-2 pl-4 text-bg shadow-lift">
        {needRefresh ? <RefreshCw size={20} className="shrink-0" /> : <WifiOff size={20} className="shrink-0" />}
        <p className="flex-1 text-sm">{needRefresh ? 'Eine neue Version ist da.' : 'Die App funktioniert jetzt auch offline.'}</p>
        {needRefresh && (
          <Button className="min-h-10 px-4 text-sm" onClick={() => updateServiceWorker(true)}>
            Aktualisieren
          </Button>
        )}
        <IconButton
          label="Schließen"
          className="size-10 text-bg hover:bg-white/10 hover:text-bg"
          onClick={() => {
            setNeedRefresh(false)
            setOfflineReady(false)
          }}
        >
          <X size={18} />
        </IconButton>
      </div>
    </div>
  )
}
