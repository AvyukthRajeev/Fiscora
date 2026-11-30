import type { ReactNode } from 'react'
import { cx } from './primitives'

// ---------------------------------------------------------------------------
// Empty state — teaches instead of taunts. Each screen passes a helpful "next
// step" so a blank canvas always points toward a concrete first action.
// ---------------------------------------------------------------------------

export function EmptyState({
  icon,
  title,
  message,
  action,
  className,
}: {
  icon: ReactNode
  title: string
  message: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cx('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent ring-1 ring-accent/20">
        {icon}
      </div>
      <h3 className="font-display text-base font-semibold tracking-tight text-slate-100">{title}</h3>
      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-slate-500">{message}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}
