import type {
  Budget,
  Category,
  IncomeSource,
  SavingsEntry,
  Transaction,
} from '../types'
import {
  allMonthDays,
  dayOfMonthIndex,
  daysInMonth,
  daysLeftInMonth,
  inMonth,
  monthKey,
  todayISO,
  weekKey,
  weekdayIndex,
  WEEKDAY_LABELS,
  weekOfMonth,
} from './date'
import { addDays, format, startOfDay } from 'date-fns'
import { money } from './money'

// ---------------------------------------------------------------------------
// Analytics engine — pure functions over the transaction set. Everything the
// dashboard, reports, insights and coaching layers read comes from here so the
// numbers are always consistent.
// ---------------------------------------------------------------------------

export interface MonthTotals {
  income: number
  expenses: number
  balance: number
}

export function monthTransactions(
  transactions: Transaction[],
  key: string,
): Transaction[] {
  return transactions.filter((t) => inMonth(t.date, key))
}

export function monthTotals(transactions: Transaction[], key: string): MonthTotals {
  const inMonthTx = monthTransactions(transactions, key)
  let income = 0
  let expenses = 0
  for (const t of inMonthTx) {
    if (t.type === 'income') income += t.amount
    else expenses += t.amount
  }
  return { income: money(income), expenses: money(expenses), balance: money(income - expenses) }
}

export function monthIncomeFromSources(
  sources: IncomeSource[],
  key: string,
): number {
  const now = new Date()
  let total = 0
  for (const s of sources) {
    if (!s.active) continue
    const startMonth = (s.receivedOn || s.createdAt || '').slice(0, 7)
    if (startMonth && key < startMonth) continue

    switch (s.frequency) {
      case 'monthly':
        if (key <= monthKey(now)) total += s.amount
        break
      case 'weekly': {
        // ~4.33 weeks per month
        if (key <= monthKey(now)) total += s.amount * 4.33
        break
      }
      case 'one-time':
        if (inMonth(s.receivedOn, key)) total += s.amount
        break
      case 'recurring':
        if (inMonth(s.receivedOn, key)) total += s.amount
        break
    }
  }
  return money(total)
}

export interface DaySpend {
  date: string
  amount: number
}

/** Daily expense totals for every day of a month (zero-filled). */
export function dailySpendSeries(transactions: Transaction[], key: string): DaySpend[] {
  const days = allMonthDays(key)
  const map = new Map<string, number>()
  for (const t of monthTransactions(transactions, key)) {
    if (t.type !== 'expense') continue
    map.set(t.date, (map.get(t.date) ?? 0) + t.amount)
  }
  return days.map((d) => ({ date: d, amount: money(map.get(d) ?? 0) }))
}

export function todaySpend(transactions: Transaction[]): number {
  const today = todayISO()
  return money(
    transactions
      .filter((t) => t.date === today && t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0),
  )
}

export function weekSpend(transactions: Transaction[], weekStartsOn: 0 | 1): number {
  const wk = weekKey(todayISO(), weekStartsOn)
  return money(
    transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => {
        return sum + (weekKey(t.date, weekStartsOn) === wk ? t.amount : 0)
      }, 0),
  )
}

export interface CategorySlice {
  category: Category
  amount: number
  pct: number
  count: number
}

export function categoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  key: string,
  type: 'expense' | 'income' = 'expense',
): CategorySlice[] {
  const inMonth = monthTransactions(transactions, key).filter((t) => t.type === type)
  const totals = new Map<string, { amount: number; count: number }>()
  for (const t of inMonth) {
    const cur = totals.get(t.categoryId) ?? { amount: 0, count: 0 }
    cur.amount += t.amount
    cur.count += 1
    totals.set(t.categoryId, cur)
  }
  const grand = [...totals.values()].reduce((s, v) => s + v.amount, 0) || 1
  return [...totals.entries()]
    .map(([id, { amount, count }]) => {
      const category = categories.find((c) => c.id === id)
      if (!category) return null
      return {
        category,
        amount: money(amount),
        pct: Math.round((amount / grand) * 100),
        count,
      }
    })
    .filter(Boolean)
    .sort((a, b) => b!.amount - a!.amount) as CategorySlice[]
}

export interface WeekSpendItem {
  label: string
  amount: number
}

/** Weekly buckets across a month (4 or 5 buckets). */
export function weeklySpend(transactions: Transaction[], key: string): WeekSpendItem[] {
  const buckets: WeekSpendItem[] = []
  const inMonth = monthTransactions(transactions, key).filter((t) => t.type === 'expense')
  const totalDays = daysInMonth(key)
  for (let w = 0; w < 5; w++) {
    const startDay = w * 7 + 1
    const endDay = Math.min((w + 1) * 7, totalDays)
    if (startDay > totalDays) break
    const amount = money(inMonth.filter((t) => weekOfMonth(t.date) === w).reduce((s, t) => s + t.amount, 0))
    buckets.push({ label: `${startDay}–${endDay}`, amount })
  }
  return buckets
}

/** Per-weekday expense average (Mon=0 … Sun=6). */
export function weekdayPattern(transactions: Transaction[], key: string): { label: string; amount: number; count: number }[] {
  const totals = Array.from({ length: 7 }, () => ({ amount: 0, count: 0 }))
  for (const t of monthTransactions(transactions, key)) {
    if (t.type !== 'expense') continue
    totals[weekdayIndex(t.date)].amount += t.amount
    totals[weekdayIndex(t.date)].count += 1
  }
  return totals.map((t, i) => ({
    label: WEEKDAY_LABELS[i],
    amount: money(t.amount),
    count: t.count,
  }))
}

// ---------------------------------------------------------------------------
// Week-over-week — the "reason to come back" metric. Compares the trailing 7
// days against the previous 7 days so a student sees immediate, personal
// progress ("you spent 18% less this week") the moment they reopen the app.
// ---------------------------------------------------------------------------

export interface WeekOverWeek {
  thisWeek: number
  lastWeek: number
  deltaPct: number // negative = spent less (good)
  trend: 'down' | 'up' | 'flat'
  since: string // ISO date 7 days ago (start of this window)
}

export function weekOverWeek(transactions: Transaction[]): WeekOverWeek {
  const today = new Date()
  const thisStart = format(addDays(startOfDay(today), -6), 'yyyy-MM-dd') // inclusive last 7 days
  const lastStart = format(addDays(startOfDay(today), -13), 'yyyy-MM-dd')
  const expenses = transactions.filter((t) => t.type === 'expense')
  const sum = (from: string, to: string) =>
    money(expenses.filter((t) => t.date >= from && t.date <= to).reduce((s, t) => s + t.amount, 0))
  const thisWeek = sum(thisStart, format(today, 'yyyy-MM-dd'))
  const lastWeek = sum(lastStart, format(addDays(startOfDay(today), -7), 'yyyy-MM-dd'))
  const deltaPct = lastWeek > 0 ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : 0
  const trend: WeekOverWeek['trend'] = deltaPct < -2 ? 'down' : deltaPct > 2 ? 'up' : 'flat'
  return { thisWeek, lastWeek, deltaPct, trend, since: thisStart }
}

/** Spending by hour-of-day bands. */
export function timeOfDayPattern(
  transactions: Transaction[],
  key: string,
): { label: string; amount: number }[] {
  const bands = [
    { label: 'Morning', from: 5, to: 12 },
    { label: 'Afternoon', from: 12, to: 17 },
    { label: 'Evening', from: 17, to: 21 },
    { label: 'Night', from: 21, to: 29 },
  ]
  return bands.map((b) => {
    const amount = money(
      monthTransactions(transactions, key)
        .filter((t) => {
          if (t.type !== 'expense') return false
          const h = parseInt(t.time.split(':')[0], 10)
          return h >= b.from && h < b.to
        })
        .reduce((s, t) => s + t.amount, 0),
    )
    return { label: b.label, amount }
  })
}

/** Cumulative vs daily spend so far this month (for "burnout date" estimate). */
export function burnoutDate(transactions: Transaction[], key: string, budget: number): string | null {
  const spent = monthTotals(transactions, key).expenses
  if (spent <= 0 || budget <= 0) return null
  const idx = dayOfMonthIndex(todayISO())
  const dailyRate = spent / Math.max(1, idx + 1)
  if (dailyRate <= 0) return null
  const daysToBurn = Math.floor((budget - spent) / dailyRate)
  if (daysToBurn < 0 || daysToBurn > Math.max(daysLeftInMonth(key), 31)) return null
  const d = new Date()
  d.setDate(d.getDate() + daysToBurn)
  const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  return daysToBurn <= 1 ? 'tomorrow' : label
}

/** Safe-to-spend-today given remaining budget and days left. */
export function safeToSpendToday(transactions: Transaction[], key: string, budget: number): number {
  const spent = monthTotals(transactions, key).expenses
  const remaining = budget - spent
  const daysLeft = Math.max(1, daysLeftInMonth(key))
  return money(Math.max(0, remaining) / daysLeft)
}

export function budgetUsage(
  budgets: Budget[],
  transactions: Transaction[],
  categories: Category[],
  key: string,
): { category: Category | null; amount: number; budget: number; pct: number }[] {
  const monthBudgets = budgets.filter((b) => b.month === key)
  const spentByCat = categoryBreakdown(transactions, categories, key)
  return monthBudgets.map((b) => {
    if (b.categoryId === null) {
      const totalExp = monthTotals(transactions, key).expenses
      return {
        category: null,
        amount: totalExp,
        budget: b.amount,
        pct: b.amount > 0 ? Math.min(100, Math.round((totalExp / b.amount) * 100)) : 0,
      }
    }
    const slice = spentByCat.find((s) => s.category.id === b.categoryId)
    const amount = slice?.amount ?? 0
    return {
      category: categories.find((c) => c.id === b.categoryId) ?? null,
      amount,
      budget: b.amount,
      pct: b.amount > 0 ? Math.min(100, Math.round((amount / b.amount) * 100)) : 0,
    }
  })
}

/** Total spent across a window of transactions. */
export function sumSpent(transactions: Transaction[]): number {
  return money(transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0))
}

export function sumIncome(transactions: Transaction[]): number {
  return money(transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0))
}

/** Need-vs-want ratio for a set of transactions. */
export function needWantRatio(transactions: Transaction[]): { need: number; want: number; mixed: number } {
  const out = { need: 0, want: 0, mixed: 0 }
  for (const t of transactions) {
    if (t.type !== 'expense') continue
    if (t.needVsWant === 'need') out.need += t.amount
    else if (t.needVsWant === 'want') out.want += t.amount
    else if (t.needVsWant === 'mixed') out.mixed += t.amount
  }
  return { need: money(out.need), want: money(out.want), mixed: money(out.mixed) }
}

/** Growth vs the previous month for a category. */
export function monthOverMonth(
  transactions: Transaction[],
  categories: Category[],
  key: string,
): { category: Category; prev: number; cur: number; deltaPct: number }[] {
  // Month keys are "YYYY-MM"; Date months are 0-indexed, so subtract 2 to
  // land on the previous calendar month (e.g. 2026-08 -> month 6 -> 2026-07).
  const prevKey = monthKey(new Date(parseInt(key.slice(0, 4)), parseInt(key.slice(5, 7)) - 2, 1))
  const prevBreak = categoryBreakdown(transactions, categories, prevKey)
  const curBreak = categoryBreakdown(transactions, categories, key)
  const map = new Map<string, { prev: number; cur: number }>()
  for (const s of prevBreak) map.set(s.category.id, { prev: s.amount, cur: 0 })
  for (const s of curBreak) {
    const entry = map.get(s.category.id) ?? { prev: 0, cur: 0 }
    entry.cur = s.amount
    map.set(s.category.id, entry)
  }
  return [...map.entries()].map(([id, v]) => ({
    category: categories.find((c) => c.id === id)!,
    prev: v.prev,
    cur: v.cur,
    deltaPct: v.prev > 0 ? Math.round(((v.cur - v.prev) / v.prev) * 100) : v.cur > 0 ? 100 : 0,
  }))
}

/** Are there any transactions logged at all? */
export function hasAnyData(transactions: Transaction[]): boolean {
  return transactions.length > 0
}

// ---------------------------------------------------------------------------
// Savings — a separate money-set-aside ledger. `manual` is what you deposited
// this month; `rollover` is last month's income you neither spent nor already
// set aside, carried forward as savings. Combined they answer "how much have I
// actually saved this month?".
// ---------------------------------------------------------------------------

function prevMonthKey(month: string): string {
  // Month in the key is 1-indexed but Date months are 0-indexed, so subtract 2.
  return monthKey(new Date(parseInt(month.slice(0, 4)), parseInt(month.slice(5, 7)) - 2, 1))
}

/** Sum of manual savings deposits recorded in a month. */
export function savingsInMonth(savings: SavingsEntry[], month: string): number {
  return money(savings.filter((e) => e.date.slice(0, 7) === month).reduce((sum, e) => sum + e.amount, 0))
}

/** Money carried into `month` from the previous month: last month's income that was neither spent nor already set aside. */
export function savingsRollover(
  transactions: Transaction[],
  incomeSources: IncomeSource[],
  savings: SavingsEntry[],
  month: string,
): number {
  const last = prevMonthKey(month)
  const income = monthTotals(transactions, last).income + monthIncomeFromSources(incomeSources, last)
  const spent = monthTotals(transactions, last).expenses
  const alreadySetAside = savingsInMonth(savings, last)
  return money(Math.max(0, income - spent - alreadySetAside))
}

/** This month's savings breakdown — what you put in by hand plus what carried over. */
export function savingsSummary(
  savings: SavingsEntry[],
  transactions: Transaction[],
  incomeSources: IncomeSource[],
  month: string,
): { manual: number; rollover: number; total: number } {
  const manual = savingsInMonth(savings, month)
  const rollover = savingsRollover(transactions, incomeSources, savings, month)
  return { manual, rollover, total: money(manual + rollover) }
}

/** Spending bursts: consecutive days where spend > 1.5x that month's daily average. */
export function detectBursts(transactions: Transaction[], key: string): { date: string; amount: number }[] {
  const daily = dailySpendSeries(transactions, key)
  const spentDays = daily.filter((d) => d.amount > 0)
  const avg = spentDays.length ? sumSpent(monthTransactions(transactions, key)) / Math.max(1, spentDays.length) : 0
  if (avg <= 0) return []
  return daily.filter((d) => d.amount > avg * 1.5).map((d) => ({ date: d.date, amount: d.amount }))
}
