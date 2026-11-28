import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './ui'

/** Bottom-Sheet (mobil) bzw. Dialog (Desktop) auf Basis von <dialog> */
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none bg-transparent p-0 backdrop:bg-[rgb(30_20_12/0.45)] sm:m-auto sm:max-w-lg"
    >
      <div className="pb-safe flex max-h-[92dvh] flex-col rounded-t-[1.75rem] bg-surface text-ink shadow-lift sm:rounded-[1.75rem]">
        <div className="flex items-center gap-2 px-6 pt-5 pb-3">
          <h2 className="flex-1 text-2xl font-semibold">{title}</h2>
          <IconButton label="Schließen" onClick={onClose} className="-mr-2">
            <X size={22} />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6">{children}</div>
        {footer && <div className="border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </dialog>
  )
}
