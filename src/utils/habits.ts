import type { Transaction } from '../types'
import { allMonthDays, todayISO } from './date'
import type { HabitScore } from '../types'

// ---------------------------------------------------------------------------
// Habit scoring — a gentle 0–100 composite that rewards consistency,
// awareness and restraint rather than punishing spending itself.
// ---------------------------------------------------------------------------

/** Local "yyyy-MM-dd" key for a Date object. */
function localKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function computeHabitScore(
  transactions: Transaction[],
  key: string,
  dailyBudget: number,
): HabitScore {
  const days = allMonthDays(key)
  const dayMap = new Map<string, { spent: number; logged: number }>()
  for (const t of transactions) {
    if (t.date.slice(0, 7) !== key) continue
    const entry = dayMap.get(t.date) ?? { spent: 0, logged: 0 }
    entry.logged += 1
    if (t.type === 'expense') entry.spent += t.amount
    dayMap.set(t.date, entry)
  }

  const today = todayISO()
  const elapsedIdx = days.findIndex((d) => d === today)
  const elapsed = elapsedIdx >= 0 ? elapsedIdx + 1 : days.length

  let noSpendDays = 0
  let lowSpendDays = 0
  let overspendDays = 0
  let daysWithLogs = 0
  let needCount = 0
  let wantCount = 0
  let mixedCount = 0

  for (let i = 0; i < elapsed; i++) {
    const d = days[i]
    const entry = dayMap.get(d)
    if (entry && entry.logged > 0) daysWithLogs += 1
    if (!entry || entry.spent === 0) {
      noSpendDays += 1
      continue
    }
    if (entry.spent <= dailyBudget * 0.5) lowSpendDays += 1
    else if (entry.spent > dailyBudget) overspendDays += 1
  }

  for (const t of transactions) {
    if (t.date.slice(0, 7) !== key || t.type !== 'expense') continue
    if (t.needVsWant === 'need') needCount += 1
    else if (t.needVsWant === 'want') wantCount += 1
    else mixedCount += 1
  }

  // logging consistency — fraction of elapsed days with any log
  const loggingConsistency = Math.round((daysWithLogs / Math.max(1, elapsed)) * 100)
  // need-vs-want balance — share of expense count logged with an explicit tag
  const tagged = needCount + wantCount + mixedCount
  const needWantBalance = Math.round((tagged / Math.max(1, transactions.filter((t) => t.type === 'expense' && t.date.slice(0, 7) === key).length)) * 100)
  // restraint — how often spend stayed under half the daily budget
  const restraint = Math.round((lowSpendDays / Math.max(1, elapsed)) * 100)

  const score = Math.round(
    Math.min(
      100,
      loggingConsistency * 0.45 +
        restraint * 0.25 +
        Math.min(100, needWantBalance) * 0.15 +
        Math.min(100, 100 - overspendDays * 14) * 0.15,
    ),
  )

  return {
    month: key,
    loggingConsistency,
    needVsWantBalance: needWantBalance,
    noSpendDays,
    lowSpendDays,
    overspendDays,
    score,
  }
}

export function habitBand(score: number): { label: string; color: string; blurb: string } {
  if (score >= 80)
    return { label: 'Excellent', color: 'rgb(var(--accent))', blurb: 'You’re tracking beautifully — keep this rhythm.' }
  if (score >= 60)
    return { label: 'Good', color: 'rgb(var(--accent))', blurb: 'Solid habits. A tiny nudge or two will level you up.' }
  if (score >= 40)
    return { label: 'Building', color: '#F5B944', blurb: 'You’re getting there. Consistency is the magic word.' }
  if (score >= 20)
    return { label: 'Wobbly', color: '#FB923C', blurb: 'Small, repeatable steps beat big overhauls. Start tiny.' }
  return { label: 'Fresh start', color: '#F87171', blurb: 'Every streak starts with one logged day. You’ve got this.' }
}

export function loggingStreak(transactions: Transaction[]): number {
  // consecutive days with at least one transaction, counting back from today
  const loggedDays = new Set(transactions.map((t) => t.date))
  let streak = 0
  const cursor = new Date()
  for (let i = 0; i < 400; i++) {
    const key = localKey(cursor)
    if (loggedDays.has(key)) {
      streak += 1
      cursor.setDate(cursor.getDate() - 1)
    } else if (i === 0 && key !== todayISO()) {
      break
    } else {
      break
    }
  }
  return streak
}

export function noSpendStreak(transactions: Transaction[]): number {
  const spendDays = new Set(
    transactions.filter((t) => t.type === 'expense').map((t) => t.date),
  )
  let streak = 0
  const cursor = new Date()
  for (let i = 0; i < 400; i++) {
    const key = localKey(cursor)
    if (!spendDays.has(key)) {
      streak += 1
      cursor.setDate(cursor.getDate() - 1)
    } else {
      break
    }
  }
  return streak
}
