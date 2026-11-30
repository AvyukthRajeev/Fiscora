import type { Category, Transaction } from '../../types'
import { CategoryIcon } from '../ui/CategoryIcon'
import { formatMoney } from '../../utils/money'
import { relativeDay, weekdayShort } from '../../utils/date'
import { cx } from '../ui/primitives'

// ---------------------------------------------------------------------------
// One transaction row — used on Home (recent) and the Transactions screen.
// Reads as a clean ledger line: icon · what · when/where · signed amount.
// ---------------------------------------------------------------------------

export function TransactionItem({
  transaction,
  category,
  currency,
  onClick,
  showDate = true,
}: {
  transaction: Transaction
  category?: Category
  currency: string
  onClick?: () => void
  showDate?: boolean
}) {
  const isExpense = transaction.type === 'expense'
  const mood = transaction.mood
  const moodEmoji = {
    happy: '😊',
    excited: '🤩',
    neutral: '😌',
    relieved: '😮‍💨',
    tired: '😪',
    stressed: '😰',
    guilty: '😬',
  }[mood ?? 'neutral']

  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'group flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors duration-150',
        onClick ? 'hover:bg-white/[0.03]' : 'cursor-default',
      )}
    >
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{ background: `${category?.color ?? '#94A3B8'}1f`, color: category?.color ?? '#94A3B8' }}
      >
        <CategoryIcon icon={category?.icon ?? 'shapes'} size={18} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm font-medium text-slate-200">
            {transaction.note?.trim() || category?.name || 'Uncategorised'}
          </span>
          {mood ? <span className="text-xs" aria-label={`Mood ${mood}`}>{moodEmoji}</span> : null}
          {transaction.needVsWant === 'want' && isExpense ? (
            <span className="rounded-md bg-amber-400/10 px-1 py-0.5 text-2xs font-semibold text-amber-300">
              want
            </span>
          ) : null}
          {transaction.recurring ? (
            <span className="text-2xs text-slate-500" title="Recurring">↻</span>
          ) : null}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-2xs text-slate-500">
          {showDate ? (
            <>
              <span className="font-medium text-slate-400">{relativeDay(transaction.date)}</span>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          <span>{category?.name ?? ''}</span>
          {transaction.merchant ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate">{transaction.merchant}</span>
            </>
          ) : null}
          {showDate ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="tnum">{transaction.time}</span>
            </>
          ) : null}
        </div>
      </div>

      <span
        className={cx(
          'shrink-0 font-display text-sm font-semibold tnum',
          isExpense ? 'text-slate-100' : 'text-emerald-400',
        )}
      >
        {isExpense ? '−' : '+'}
        {formatMoney(transaction.amount, currency)}
      </span>
    </button>
  )
}

export function TransactionDateHeader({ date }: { date: string }) {
  return (
    <div className="sticky top-0 z-10 -mx-2 mb-1 flex items-center gap-2 bg-ink-900/80 px-2 py-2 backdrop-blur-md">
      <span className="text-2xs font-semibold uppercase tracking-[0.14em] text-slate-500">
        {relativeDay(date)}
      </span>
      <span className="text-2xs text-slate-600 tnum">{weekdayShort(date)}</span>
      <div className="h-px flex-1 bg-white/[0.05]" />
      <span className="text-2xs text-slate-500">{date}</span>
    </div>
  )
}
