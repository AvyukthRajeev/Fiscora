import { ChevronLeft, ChevronRight } from 'lucide-react'
import { format, addMonths } from 'date-fns'
import { cx } from './primitives'

// ---------------------------------------------------------------------------
// Compact month stepper — used to browse past reports and dashboards.
// ---------------------------------------------------------------------------

export function MonthPicker({
  value,
  onChange,
  allowFuture,
  className,
}: {
  value: string // "YYYY-MM"
  onChange: (key: string) => void
  allowFuture?: boolean
  className?: string
}) {
  const date = new Date(parseInt(value.slice(0, 4)), parseInt(value.slice(5, 7)) - 1, 1)
  const isCurrentMonth = value >= format(new Date(), 'yyyy-MM')
  const canGoNext = allowFuture || value < format(new Date(), 'yyyy-MM')

  return (
    <div className={cx('flex items-center justify-between rounded-xl border border-white/[0.06] bg-ink-800/70 px-2 py-1.5', className)}>
      <button
        type="button"
        aria-label="Previous month"
        onClick={() => onChange(format(addMonths(date, -1), 'yyyy-MM'))}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-200"
      >
        <ChevronLeft size={16} />
      </button>
      <span className="font-display text-sm font-semibold tracking-tight text-slate-200 tnum">
        {format(date, 'MMMM yyyy')}
        {isCurrentMonth ? <span className="ml-1.5 text-2xs font-semibold uppercase tracking-wider text-accent">Now</span> : null}
      </span>
      <button
        type="button"
        aria-label="Next month"
        disabled={!canGoNext}
        onClick={() => onChange(format(addMonths(date, 1), 'yyyy-MM'))}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-200 disabled:opacity-30 disabled:pointer-events-none"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  )
}
