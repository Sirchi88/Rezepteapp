import { useEffect, useRef } from 'react'
import { Button } from './ui'

export function ConfirmSheet({
  open,
  title,
  message,
  confirmLabel = 'Bestätigen',
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message?: string
  confirmLabel?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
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
        onCancel()
      }}
      onClick={(e) => e.target === ref.current && onCancel()}
      className="m-0 mt-auto w-full max-w-none bg-transparent p-0 backdrop:bg-[rgb(30_20_12/0.45)] sm:m-auto sm:max-w-md"
    >
      <div className="pb-safe rounded-t-[1.75rem] bg-surface p-6 text-ink shadow-lift sm:rounded-[1.75rem]">
        <h2 className="mb-2 text-2xl font-semibold">{title}</h2>
        {message && <p className="mb-6 text-ink-soft">{message}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onCancel}>
            Abbrechen
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
