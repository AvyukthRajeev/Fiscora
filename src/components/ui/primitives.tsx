import type { ReactNode } from 'react'
import type { InsightKind } from '../../types'

// ---------------------------------------------------------------------------
// Small visual primitives shared across every screen. Kept dependency-light
// and class-driven so the whole app reads as one system.
// ---------------------------------------------------------------------------

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ')
}

export function Card({
  children,
  className,
  hover,
  onClick,
}: {
  children: ReactNode
  className?: string
  hover?: boolean
  onClick?: () => void
}) {
  return (
    <div
      onClick={onClick}
      className={cx('card', hover && 'card-hover', onClick && 'cursor-pointer', className)}
    >
      {children}
    </div>
  )
}

export function SectionTitle({
  children,
  action,
  className,
}: {
  children: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cx('flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5', className)}>
      <h2 className="font-display text-sm font-semibold tracking-tight text-slate-200">{children}</h2>
      {action}
    </div>
  )
}

export function Stat({
  label,
  value,
  sub,
  tone = 'default',
  align = 'left',
}: {
  label: string
  value: ReactNode
  sub?: ReactNode
  tone?: 'default' | 'accent' | 'positive' | 'negative' | 'warning' | 'muted'
  align?: 'left' | 'right'
}) {
  const toneClass = {
    default: 'text-slate-100',
    accent: 'text-accent',
    positive: 'text-emerald-400',
    negative: 'text-rose-400',
    warning: 'text-amber-300',
    muted: 'text-slate-400',
  }[tone]
  return (
    <div className={cx('flex flex-col gap-0.5 min-w-0', align === 'right' && 'items-end text-right')}>
      <span className="stat-label">{label}</span>
      <span className={cx('font-display text-base sm:text-xl font-semibold tracking-tight tnum truncate max-w-full', toneClass)}>{value}</span>
      {sub ? <span className="text-2xs text-slate-500 truncate max-w-full">{sub}</span> : null}
    </div>
  )
}

export function ProgressBar({
  value,
  max,
  color,
  className,
  height = 8,
}: {
  value: number
  max: number
  color?: string
  className?: string
  height?: number
}) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  const autoColor =
    pct >= 100 ? '#F87171' : pct >= 90 ? '#FB923C' : pct >= 75 ? '#F5B944' : 'rgb(var(--accent))'
  return (
    <div
      className={cx('w-full overflow-hidden rounded-full bg-white/[0.06]', className)}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={{ width: `${pct}%`, background: color ?? autoColor }}
      />
    </div>
  )
}

const badgeTone: Record<InsightKind, string> = {
  warning: 'bg-rose-500/12 text-rose-300 border-rose-500/20',
  positive: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/20',
  suggestion: 'bg-sky-500/12 text-sky-300 border-sky-500/20',
  info: 'bg-white/[0.05] text-slate-300 border-white/[0.08]',
}

export function Badge({ kind, children }: { kind: InsightKind | 'default'; children: ReactNode }) {
  const cls = kind === 'default' ? 'bg-white/[0.05] text-slate-300 border-white/[0.08]' : badgeTone[kind]
  return <span className={cx('chip border', cls)}>{children}</span>
}

export function Divider({ className }: { className?: string }) {
  return <div className={cx('divider', className)} />
}

export function KeyValue({ k, v }: { k: ReactNode; v: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 text-sm">
      <span className="text-slate-500">{k}</span>
      <span className="text-slate-200 font-medium text-right tnum">{v}</span>
    </div>
  )
}

export function Pill({
  active,
  children,
  onClick,
  className,
}: {
  active?: boolean
  children: ReactNode
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'chip border transition-all duration-200 focus:outline-none',
        active
          ? 'bg-accent/15 text-accent border-accent/30'
          : 'bg-white/[0.03] text-slate-400 border-white/[0.06] hover:text-slate-200 hover:bg-white/[0.06]',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  size = 'md',
}: {
  options: { value: T; label: ReactNode }[]
  value: T
  onChange: (v: T) => void
  className?: string
  size?: 'sm' | 'md'
}) {
  return (
    <div
      className={cx(
        'inline-flex items-center gap-1 rounded-xl border border-white/[0.06] p-1 glass',
        className,
      )}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            'rounded-lg font-semibold transition-all duration-200 focus:outline-none',
            size === 'sm' ? 'px-2.5 py-1 text-2xs' : 'px-3 py-1.5 text-xs',
            value === o.value
              ? 'bg-accent/15 text-accent'
              : 'text-slate-500 hover:text-slate-300',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function IconButton({
  children,
  onClick,
  label,
  className,
  danger,
}: {
  children: ReactNode
  onClick?: () => void
  label: string
  className?: string
  danger?: boolean
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cx(
        'inline-flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50',
        danger
          ? 'text-slate-500 hover:text-rose-300 hover:bg-rose-500/10'
          : 'text-slate-500 hover:text-slate-200 hover:bg-white/[0.06]',
        className,
      )}
    >
      {children}
    </button>
  )
}
