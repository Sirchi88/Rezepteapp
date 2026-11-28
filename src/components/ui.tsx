import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { Minus, Plus } from 'lucide-react'

export function cx(...c: Array<string | false | null | undefined>) {
  return c.filter(Boolean).join(' ')
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const VARIANT: Record<Variant, string> = {
  primary: 'bg-primary text-primary-ink hover:bg-primary-hover shadow-soft',
  secondary: 'bg-surface text-ink border-[1.5px] border-line hover:bg-surface-2',
  ghost: 'text-ink-soft hover:bg-surface-2 hover:text-ink',
  danger: 'bg-surface text-danger border-[1.5px] border-line hover:bg-surface-2',
}

export function Button({
  variant = 'primary',
  icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: ReactNode }) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-medium transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none',
        VARIANT[variant],
        className,
      )}
    >
      {icon}
      {children}
    </button>
  )
}

export function IconButton({
  label,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full text-ink-soft transition hover:bg-surface-2 hover:text-ink active:scale-95 disabled:opacity-40',
        // Standardgröße nur, wenn keine eigene angegeben ist
        !/\bsize-/.test(className ?? '') && 'size-12',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-[var(--radius-card)] bg-surface shadow-soft', className)}>{children}</div>
}

export function Label({ children, htmlFor, hint }: { children: ReactNode; htmlFor?: string; hint?: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between gap-2 text-sm font-medium text-ink-soft">
      <span>{children}</span>
      {hint && <span className="text-xs font-normal text-ink-faint">{hint}</span>}
    </label>
  )
}

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { ai?: boolean }>(
  function TextInput({ className, ai, ...rest }, ref) {
    return <input ref={ref} {...rest} className={cx('field', ai && 'field-ai', className)} />
  },
)

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { ai?: boolean }>(
  function TextArea({ className, ai, ...rest }, ref) {
    return <textarea ref={ref} {...rest} className={cx('field resize-none leading-relaxed', ai && 'field-ai', className)} />
  },
)

export function Stepper({
  value,
  onChange,
  min = 1,
  max = 99,
  step = 1,
  label,
  suffix,
}: {
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  label: string
  suffix?: ReactNode
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-line bg-surface p-1">
      <IconButton label={`${label} verringern`} className="size-10" onClick={() => onChange(Math.max(min, value - step))} disabled={value <= min}>
        <Minus size={18} />
      </IconButton>
      <span className="min-w-14 text-center font-semibold tabular-nums" aria-live="polite">
        {value}
        {suffix && <span className="ml-1 font-normal text-ink-soft">{suffix}</span>}
      </span>
      <IconButton label={`${label} erhöhen`} className="size-10" onClick={() => onChange(Math.min(max, value + step))} disabled={value >= max}>
        <Plus size={18} />
      </IconButton>
    </div>
  )
}

export function Chip({
  active,
  children,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        'inline-flex min-h-10 items-center gap-1.5 rounded-full border-[1.5px] px-3.5 text-sm font-medium transition active:scale-[0.97]',
        active ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface text-ink-soft hover:text-ink',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-[1.375rem] font-semibold">{children}</h2>
      {action}
    </div>
  )
}

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 flex size-20 items-center justify-center rounded-full bg-accent-soft text-accent">{icon}</div>
      <h2 className="mb-2 text-2xl font-semibold">{title}</h2>
      <div className="text-ink-soft">{children}</div>
    </div>
  )
}

/** Kleine KI-Markierung */
export function AiBadge({ title = 'Von der KI ergänzt' }: { title?: string }) {
  return (
    <span title={title} aria-label={title} className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-ai-soft text-[0.7rem] text-ai">
      ✦
    </span>
  )
}
