import type { MoneyPersonalityId, Transaction } from '../types'
import { monthTransactions, needWantRatio } from './analytics'
import { allMonthDays } from './date'

// ---------------------------------------------------------------------------
// Money personality — a friendly behavioural label computed from real signals:
// entry consistency, overspending, need-vs-want balance and category spread.
// Never a verdict; always a mirror with a way forward.
// ---------------------------------------------------------------------------

export interface PersonalityProfile {
  id: MoneyPersonalityId
  title: string
  iconKey: string
  blurb: string
  strengths: string[]
  focus: string[]
}

export const PERSONALITIES: Record<MoneyPersonalityId, Omit<PersonalityProfile, 'id'>> = {
  planner: {
    title: 'The Planner',
    iconKey: 'map',
    blurb: 'You track almost every rupee and mostly spend on what matters. Your month has a shape to it.',
    strengths: ['Consistent logging', 'Low overspending', 'Conscious need/want choices'],
    focus: ['Leave a little room for guilt-free fun so plans don\'t feel rigid'],
  },
  balanced: {
    title: 'The Balanced Spender',
    iconKey: 'scale',
    blurb: 'You log often, spend on both needs and wants, and keep things mostly within reach. Healthy middle ground.',
    strengths: ['Steady rhythm', 'Good self-awareness', 'Flexible habits'],
    focus: ['Guard the month-end — the middle weeks are your sweet spot'],
  },
  saver: {
    title: 'The Natural Saver',
    iconKey: 'piggy-bank',
    blurb: 'You spend less than your plan and lean heavily toward needs. Your money goes far.',
    strengths: ['Low spend rate', 'Strong restraint', 'High savings potential'],
    focus: ['Make sure saving doesn\'t tip into missing experiences you actually value'],
  },
  impulsive: {
    title: 'The Impulse Spender',
    iconKey: 'zap',
    blurb: 'Spending happens in quick bursts, often on wants and snacks. Great energy — needs a little rhythm.',
    strengths: ['You notice and log your spends', 'Fast learner energy'],
    focus: ['Try the 24-hour pause on wants', 'Small "safe spend" daily cap'],
  },
  inconsistent: {
    title: 'The Sometimes-Tracker',
    iconKey: 'timer',
    blurb: 'Your entries come in waves, so the data is patchy. The good news: the more you log, the clearer your money gets.',
    strengths: ['You\'re here — that\'s the start'],
    focus: ['Just 1 log a day builds the whole picture', 'Use the quick-add on the home screen'],
  },
}

export function computePersonality(
  transactions: Transaction[],
  key: string,
): PersonalityProfile {
  const month = monthTransactions(transactions, key)
  const expenses = month.filter((t) => t.type === 'expense')
  const days = allMonthDays(key)
  const elapsed = days.filter((d) => d <= new Date().toISOString().slice(0, 10)).length || days.length

  if (expenses.length === 0) {
    return { id: 'inconsistent', ...PERSONALITIES.inconsistent }
  }

  const loggedDays = new Set(expenses.map((t) => t.date)).size
  const consistency = loggedDays / Math.max(1, elapsed)
  const ratio = needWantRatio(expenses)
  const wantShare = ratio.want / Math.max(1, ratio.need + ratio.want + ratio.mixed)

  // daily spend relative to a soft "expected" (mean + one stdev)
  const perDay = expenses.map((t) => t.amount)
  const mean = perDay.reduce((s, v) => s + v, 0) / Math.max(1, perDay.length)
  const variance = perDay.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(1, perDay.length)
  const stddev = Math.sqrt(variance)
  const bursts = expenses.filter((t) => t.amount > mean + stddev * 1.25).length
  const burstRate = bursts / Math.max(1, expenses.length)

  // category spread
  const catCount = new Set(expenses.map((t) => t.categoryId)).size

  let id: MoneyPersonalityId
  if (consistency >= 0.7 && wantShare <= 0.35 && burstRate <= 0.12) id = 'planner'
  else if (consistency >= 0.55 && wantShare <= 0.5 && burstRate <= 0.2) id = 'balanced'
  else if (wantShare <= 0.22 && burstRate <= 0.1) id = 'saver'
  else if (burstRate >= 0.22 && wantShare >= 0.45) id = 'impulsive'
  else if (catCount < 4 && consistency < 0.5) id = 'inconsistent'
  else if (consistency < 0.4) id = 'inconsistent'
  else if (burstRate >= 0.25) id = 'impulsive'
  else if (wantShare >= 0.55) id = 'impulsive'
  else id = 'balanced'

  return { id, ...PERSONALITIES[id] }
}
