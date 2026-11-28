import { cx } from './ui'

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center gap-4 py-3 text-left"
    >
      <span className="flex-1">
        <span className="block font-medium">{label}</span>
        {description && <span className="block text-sm text-ink-soft">{description}</span>}
      </span>
      <span className={cx('relative h-8 w-14 shrink-0 rounded-full transition', checked ? 'bg-accent' : 'bg-line')}>
        <span className={cx('absolute top-1 size-6 rounded-full bg-surface shadow-soft transition-all', checked ? 'left-7' : 'left-1')} />
      </span>
    </button>
  )
}
