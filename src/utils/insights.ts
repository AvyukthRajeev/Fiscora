import type { Category, Transaction } from '../types'
import type { Insight } from '../types'
import { uid } from './id'
import {
  categoryBreakdown,
  detectBursts,
  monthOverMonth,
  monthTotals,
  needWantRatio,
  todaySpend,
  safeToSpendToday,
  weekdayPattern,
} from './analytics'
import { daysLeftInMonth, monthKey, todayISO } from './date'
import { formatMoney } from './money'

// ---------------------------------------------------------------------------
// Money coach — a rule-based insight engine that reads the data and speaks in
// short, warm, practical sentences. Messages are always supportive: they name
// a behaviour, not the person.
// ---------------------------------------------------------------------------

export interface InsightInput {
  transactions: Transaction[]
  categories: Category[]
  month: string
  currency: string
  dailyBudget: number
  monthBudget: number
  coachingEnabled: boolean
}

export function generateInsights(input: InsightInput): Insight[] {
  if (!input.coachingEnabled) return []
  const { transactions, categories, month, currency } = input
  const out: Insight[] = []
  const push = (kind: Insight['kind'], title: string, message: string, categoryId?: string) => {
    out.push({ id: uid('ins-'), kind, title, message, categoryId, date: todayISO(), read: false, pinned: false })
  }

  const totals = monthTotals(transactions, month)
  const fmt = (n: number) => formatMoney(n, currency)
  // Month keys are "YYYY-MM"; Date months are 0-indexed, so subtract 2.
  const prevKey = monthKey(new Date(parseInt(month.slice(0, 4)), parseInt(month.slice(5, 7)) - 2, 1))
  const prevTotals = monthTotals(transactions, prevKey)

  // 1 — overspending vs budget
  if (input.monthBudget > 0) {
    const pct = Math.round((totals.expenses / input.monthBudget) * 100)
    if (pct >= 100) {
      push('warning', 'Month budget crossed', `You’ve spent ${fmt(totals.expenses)} of your ${fmt(input.monthBudget)} budget. From here, every rupee is borrowed from next month.`)
    } else if (pct >= 75) {
      push('warning', 'Budget getting tight', `${pct}% of your monthly budget is used. You can keep going — just let wants wait for a few days.`)
    } else if (pct >= 50) {
      push('info', 'Halfway check-in', `You’ve used ${pct}% of your budget with ${daysLeftInMonth(month)} days left. Comfortable but worth watching.`)
    }
  }

  // 2 — safe to spend today
  const sts = safeToSpendToday(transactions, month, input.monthBudget)
  if (sts > 0) {
    push('info', 'Your pace today', `You can safely spend ${fmt(sts)} today and still finish the month on plan.`)
  }

  // 3 — today vs daily budget
  const today = todaySpend(transactions)
  if (today > input.dailyBudget && input.dailyBudget > 0) {
    push('warning', 'Heavy spend day', `You’ve already spent ${fmt(today)} today — above your ${fmt(input.dailyBudget)} daily pace. One pause before the next tap can save the week.`)
  } else if (today > 0 && today <= input.dailyBudget) {
    push('positive', 'On a good pace', `Today’s ${fmt(today)} stays inside your daily comfort zone. Solid.`)
  }

  // 4 — MoM category movements
  const mom = monthOverMonth(transactions, categories, month)
  const risers = mom.filter((m) => m.cur > 0 && m.cur >= m.prev * 1.4 && m.deltaPct >= 40).sort((a, b) => b.deltaPct - a.deltaPct)
  const fallers = mom.filter((m) => m.cur > 0 && m.cur < m.prev * 0.6 && m.prev > 0).sort((a, b) => a.deltaPct - b.deltaPct)
  if (risers[0]) {
    push(
      'warning',
      `${risers[0].category.name} is climbing`,
      `You’ve spent ${fmt(risers[0].cur)} on ${risers[0].category.name.toLowerCase()} — ${Math.abs(risers[0].deltaPct)}% more than last month. A quick look at why could save real money.`,
      risers[0].category.id,
    )
  }
  if (fallers[0]) {
    push(
      'positive',
      `${fallers[0].category.name} is down`,
      `You trimmed ${fallers[0].category.name.toLowerCase()} by ${Math.abs(fallers[0].deltaPct)}% vs last month. That choice is compounding.`,
      fallers[0].category.id,
    )
  }

  // 5 — top category concentration
  const breakdown = categoryBreakdown(transactions, categories, month)
  if (breakdown[0] && breakdown[0].pct >= 40) {
    const top = breakdown[0]
    push(
      'suggestion',
      `${top.category.name} is your biggest slice`,
      `${top.pct}% of this month’s spending sits in ${top.category.name.toLowerCase()} (${fmt(top.amount)}). Even a 10% trim there frees up a lot.`,
      top.category.id,
    )
  }

  // 6 — need vs want
  const ratio = needWantRatio(transactions)
  const tagged = ratio.need + ratio.want + ratio.mixed
  if (tagged > 0) {
    const wantShare = ratio.want / tagged
    if (wantShare >= 0.5) {
      push('suggestion', 'Wants are leading', `${fmt(ratio.want)} went to wants this month — over half your tagged spend. Try the 24-hour rule on the next one.`)
    } else if (wantShare <= 0.25) {
      push('positive', 'Needs-first month', `Most of your tagged spending is on needs. That discipline is exactly how money stretches.`)
    }
  }

  // 7 — weekday pattern
  const wd = weekdayPattern(transactions, month)
  const weekdayAvg = wd.slice(0, 5).reduce((s, w) => s + w.amount, 0) / 5
  const weekendAvg = (wd[5].amount + wd[6].amount) / 2
  if (weekdayAvg > 0 && weekendAvg > weekdayAvg * 1.5) {
    push('info', 'Weekend heaviness', `Weekends average ${fmt(weekendAvg)} vs ${fmt(weekdayAvg)} on weekdays. Outings are great — a soft cap on them keeps the month safe.`)
  }
  if (wd[4] && wd[4].amount === Math.max(...wd.map((w) => w.amount)) && wd[4].amount > weekdayAvg * 1.3) {
    push('suggestion', 'Fridays run hot', `Friday is your biggest spending day this month. Knowing that, you can plan ahead instead of reacting.`)
  }

  // 8 — burst detection
  const bursts = detectBursts(transactions, month)
  if (bursts.length >= 3) {
    push('warning', 'Spending in bursts', `You’ve had ${bursts.length} high-spend days this month. Spread-out spending is easier on the wallet than bursts.`)
  }

  // 9 — positive reinforcement when things are healthy
  if (totals.expenses > 0 && totals.expenses <= input.monthBudget * 0.7 && prevTotals.expenses > 0) {
    if (totals.expenses < prevTotals.expenses) {
      push('positive', 'Month-on-month progress', `You’ve spent ${fmt(totals.expenses)} so far vs ${fmt(prevTotals.expenses)} by the same point last month. Real improvement.`)
    }
  }

  // 10 — logging nudge
  const loggedDays = new Set(transactions.filter((t) => t.date.slice(0, 7) === month).map((t) => t.date)).size
  if (loggedDays <= 3 && month === monthKey(new Date())) {
    push('info', 'Let’s fill in the picture', `Only ${loggedDays} days are logged this month. Even one entry a day makes the insights far sharper.`)
  }

  return out
}

/** Staleness guard: refresh insights when a new month begins or data changes. */
export function dedupeInsights(insights: Insight[]): Insight[] {
  return insights.filter((i) => i.date.slice(0, 7) === monthKey(new Date()))
}
