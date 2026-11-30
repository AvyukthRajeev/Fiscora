import { useEffect, useState } from 'react'
import { TrendingDown, TrendingUp, Minus, Bell, Sparkles } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { Card, cx } from './primitives'
import { formatMoney } from '../../utils/money'
import { weekOverWeek } from '../../utils/analytics'

// ---------------------------------------------------------------------------
// Weekly nudge — the "reason to reopen" hook. On app open it shows a personal
// week-over-week progress card ("you spent 18% less than last week"). This is
// the dopamine that pulls students back daily, not the logging chore itself.
// It also quietly asks for notification permission so future weekly nudges can
// arrive even when the app is closed.
// ---------------------------------------------------------------------------

export function WeeklyNudge() {
  const { transactions, preferences } = useStore()
  const currency = preferences.currency
  const [dismissed, setDismissed] = useState(false)
  const [askedNotify, setAskedNotify] = useState(false)

  const wow = weekOverWeek(transactions)
  const hasEnoughData = wow.thisWeek > 0 || wow.lastWeek > 0

  useEffect(() => {
    if (!hasEnoughData) return
    if (!preferences.notificationsEnabled) return
    if (askedNotify) return
    if (typeof Notification === 'undefined') return
    if (Notification.permission === 'default') {
      // Ask once, politely, after the user has engaged with the app.
      const t = setTimeout(() => {
        Notification.requestPermission().catch(() => {})
        setAskedNotify(true)
      }, 2500)
      return () => clearTimeout(t)
    }
    setAskedNotify(true)
  }, [hasEnoughData, preferences.notificationsEnabled, askedNotify])

  if (!hasEnoughData || dismissed) return null

  const good = wow.trend === 'down'
  const Icon = wow.trend === 'down' ? TrendingDown : wow.trend === 'up' ? TrendingUp : Minus

  const headline =
    wow.trend === 'flat'
      ? 'Steady week — nice and predictable.'
      : good
        ? `You spent ${Math.abs(wow.deltaPct)}% less than last week`
        : `You spent ${wow.deltaPct}% more than last week`

  const sub =
    wow.trend === 'flat'
      ? 'Keep the streak going — a quick log keeps you honest.'
      : good
        ? 'Small wins compound. That’s real money kept in your pocket.'
        : 'No judgement — tap a quick-log to get back on track this week.'

  return (
    <Card className="relative overflow-hidden border border-white/[0.07] p-4 sm:p-5">
      <div
        className={cx(
          'pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-20 blur-3xl',
          good ? 'bg-emerald-500' : 'bg-rose-500',
        )}
      />
      <div className="relative flex items-start gap-3">
        <span
          className={cx(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            good ? 'bg-emerald-500/15 text-emerald-300' : wow.trend === 'up' ? 'bg-rose-500/15 text-rose-300' : 'bg-slate-500/15 text-slate-300',
          )}
        >
          <Icon size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Sparkles size={12} className="text-amber-300" />
            <span className="text-2xs font-semibold uppercase tracking-[0.16em] text-slate-500">This week</span>
          </div>
          <h3 className="mt-1 font-display text-base font-semibold text-slate-100">{headline}</h3>
          <p className="mt-1 text-sm text-slate-400">{sub}</p>
          <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/[0.05] pt-3">
            <div>
              <div className="text-2xs uppercase tracking-wide text-slate-500">Last 7 days</div>
              <div className="font-display text-sm font-semibold tnum text-slate-200">{formatMoney(wow.thisWeek, currency)}</div>
            </div>
            <div>
              <div className="text-2xs uppercase tracking-wide text-slate-500">Previous 7</div>
              <div className="font-display text-sm font-semibold tnum text-slate-400">{formatMoney(wow.lastWeek, currency)}</div>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
          className="shrink-0 text-slate-600 hover:text-slate-400"
        >
          <Bell size={14} />
        </button>
      </div>
    </Card>
  )
}
