import type { Budget, Category, IncomeSource, Transaction } from '../types'
import type { ReportData } from '../types'
import {
  categoryBreakdown,
  dailySpendSeries,
  monthIncomeFromSources,
  monthTotals,
  weeklySpend,
} from './analytics'
import { computeHabitScore } from './habits'
import { computePersonality } from './personality'
import { monthLabel, weekdayShort, dayLabel } from './date'
import { formatMoney, money } from './money'

// ---------------------------------------------------------------------------
// Monthly report sheet builder — a clean, printable "statement" derived from
// transactions, budgets, habits and personality.
// ---------------------------------------------------------------------------

export function buildReport(
  transactions: Transaction[],
  categories: Category[],
  budgets: Budget[],
  currency: string,
  month: string,
  incomeSources: IncomeSource[],
): ReportData {
  const monthTx = transactions.filter((t) => t.date.slice(0, 7) === month)
  const totals = monthTotals(transactions, month)
  const breakExpense = categoryBreakdown(transactions, categories, month, 'expense')

  const topCategories = breakExpense.slice(0, 4)
  const bottomCategories = [...breakExpense].reverse().slice(0, 3).filter((c) => c.amount > 0)

  // biggest spending day
  const daily = dailySpendSeries(transactions, month)
  let biggestDay: { date: string; amount: number } | null = null
  for (const d of daily) {
    if (biggestDay === null || d.amount > biggestDay.amount) {
      biggestDay = { date: d.date, amount: d.amount }
    }
  }
  if (biggestDay !== null && biggestDay.amount <= 0) biggestDay = null

  // highest spending week
  const weeks = weeklySpend(transactions, month)
  let highestWeek: { label: string; amount: number } | null = null
  let hi = 0
  for (let i = 0; i < weeks.length; i++) {
    const w = weeks[i]
    if (w.amount > hi) {
      hi = w.amount
      highestWeek = { label: `Week ${i + 1}`, amount: w.amount }
    }
  }
  if (highestWeek !== null && highestWeek.amount <= 0) highestWeek = null

  // overspent categories (where category budget exists)
  const overspentCategories = budgets
    .filter((b) => b.month === month && b.categoryId)
    .map((b) => {
      const cat = categories.find((c) => c.id === b.categoryId)
      if (!cat) return null
      const spent = breakExpense.find((c) => c.category.id === b.categoryId)?.amount ?? 0
      return { category: cat, spent, budget: b.amount }
    })
    .filter((x): x is { category: Category; spent: number; budget: number } => x !== null)
    .filter((x) => x.spent > x.budget)

  const overallBudget = budgets.find((b) => b.month === month && b.categoryId === null)
  const dailyBudget = overallBudget ? overallBudget.amount / new Date(parseInt(month.slice(0, 4)), parseInt(month.slice(5, 7)), 0).getDate() : 100
  const sourcesIncome = monthIncomeFromSources(incomeSources, month)
  const totalIncome = money(totals.income + sourcesIncome)
  const savingsRate =
    totalIncome > 0 && (totals.expenses > 0 || monthTx.length > 0)
      ? money(((totalIncome - totals.expenses) / totalIncome) * 100)
      : 0
  const habitScore = computeHabitScore(transactions, month, dailyBudget)
  const personality = computePersonality(transactions, month)

  // patterns — plain-language findings
  const patterns: string[] = []
  const needs = monthTx.filter((t) => t.needVsWant === 'need').reduce((s, t) => s + t.amount, 0)
  const wants = monthTx.filter((t) => t.needVsWant === 'want').reduce((s, t) => s + t.amount, 0)
  if (wants > needs && wants + needs > 0) patterns.push(`Wants (${formatMoney(wants, currency)}) outweighed needs (${formatMoney(needs, currency)}) this month.`)
  if (breakExpense[0]) patterns.push(`${breakExpense[0].category.name} was your largest category at ${breakExpense[0].pct}% of spending.`)
  if (habitScore.noSpendDays > 0) patterns.push(`You had ${habitScore.noSpendDays} no-spend day${habitScore.noSpendDays > 1 ? 's' : ''} — that’s real restraint.`)
  if (breakExpense[0] && breakExpense[1] && breakExpense[0].amount > breakExpense[1].amount * 3) patterns.push(`Spending is concentrated: ${breakExpense[0].category.name} is over 3× your next-biggest category.`)
  if (patterns.length === 0) patterns.push('A steady month with no standout spikes. The quiet ones matter too.')

  const advice: string[] = []
  if (biggestDay) advice.push(`Your biggest spending day was ${dayLabel(biggestDay.date)} (${formatMoney(biggestDay.amount, currency)}). Note what drove it.`)
  if (overspentCategories[0]) advice.push(`Consider a lighter cap on ${overspentCategories.map((o) => o.category.name).slice(0, 2).join(' and ')} next month.`)
  if (habitScore.overspendDays >= 5) advice.push(`${habitScore.overspendDays} days went over your daily pace — a small daily allowance could help smooth those out.`)
  if (habitScore.loggingConsistency < 60) advice.push(`Logging hit ${habitScore.loggingConsistency}% consistency. Aim for one entry per day.`)
  if (savingsRate < 0 && totalIncome > 0) advice.push('Spending outpaced income this month. Trim wants first — needs always come before the fun.')
  if (savingsRate > 0 && savingsRate < 20) advice.push(`You kept ${savingsRate.toFixed(0)}% of income. Pushing that to 20% builds a real cushion fast.`)
  if (advice.length === 0) advice.push('Keep the rhythm you’ve built — consistency is doing the heavy lifting.')

  return {
    month,
    monthLabel: monthLabel(month),
    totalIncome: totalIncome,
    totalExpenses: totals.expenses,
    remaining: money(totalIncome - totals.expenses),
    savingsRate,
    topCategories,
    bottomCategories,
    biggestDay,
    highestWeek,
    overspentCategories,
    patterns,
    habitScore,
    advice,
    personality,
  }
}

export const WEEKDAY_NAME = (iso: string) => weekdayShort(iso)
