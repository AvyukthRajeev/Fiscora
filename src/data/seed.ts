import type {
  AppData,
  Category,
  DebtEntry,
  Goal,
  IncomeSource,
  MoodTag,
  PaymentMode,
  Transaction,
} from '../types'
import { createDefaultCategories } from './categories'
import { uid } from '../utils/id'
import { monthKey } from '../utils/date'
import { todayISO } from '../utils/date'

// ---------------------------------------------------------------------------
// Sample data — a believable campus money story across the previous month and
// the current one, so every screen (dashboards, reports, insights, patterns,
// personality) has something real to show on first launch.
// ---------------------------------------------------------------------------

interface TSeed {
  day: number
  monthOffset?: number // 0 = current month, -1 = previous
  cat: string
  sub?: string
  amount: number
  need?: 'need' | 'want' | 'mixed'
  mood?: MoodTag
  mode?: PaymentMode
  merchant?: string
  note?: string
}

const P = (): PaymentMode => 'upi'

function seedTransactions(categories: Category[], scale = 1): Transaction[] {
  const byName = (name: string) => categories.find((c) => c.name === name)!
  const mk = (s: TSeed, key: string): Transaction => {
    const day = String(s.day).padStart(2, '0')
    return {
      id: uid('tx-'),
      type: 'expense',
      amount: Math.round(s.amount * scale),
      categoryId: byName(s.cat).id,
      subcategory: s.sub,
      date: `${key}-${day}`,
      time: `${(9 + (s.day % 12)).toString().padStart(2, '0')}:${(s.day % 2 ? 15 : 45).toString().padStart(2, '0')}`,
      note: s.note,
      merchant: s.merchant,
      paymentMode: s.mode ?? P(),
      needVsWant: s.need ?? (s.cat === 'Snacks' || s.cat === 'Entertainment' || s.cat === 'Shopping' ? 'want' : 'need'),
      mood: s.mood,
      tags: [],
      recurring: false,
      goalId: null,
      createdAt: new Date().toISOString(),
    }
  }

  const cur = monthKey(new Date())
  const prev = monthKey(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1))

  const mkPrev = (s: TSeed) => mk({ ...s, monthOffset: -1 }, prev)
  const mkCur = (s: TSeed) => mk(s, cur)

  // ----- Previous month (a full, mostly-healthy month) -----
  const prevSeeds: TSeed[] = [
    { day: 1, cat: 'Food', sub: 'Restaurant', amount: 420, need: 'need', merchant: 'Baba Bites', mood: 'happy' },
    { day: 2, cat: 'Canteen', sub: 'Lunch', amount: 90 },
    { day: 3, cat: 'Snacks', sub: 'Chips', amount: 40, mood: 'neutral' },
    { day: 4, cat: 'Transport', sub: 'Metro card', amount: 300, need: 'need' },
    { day: 5, cat: 'Canteen', sub: 'Breakfast', amount: 60 },
    { day: 6, cat: 'Stationery', sub: 'Printouts', amount: 45, need: 'need', merchant: 'Printo' },
    { day: 7, cat: 'Travel', sub: 'Home trip', amount: 450, need: 'need', merchant: 'IRCTC' },
    { day: 8, cat: 'Canteen', sub: 'Lunch', amount: 95 },
    { day: 9, cat: 'Snacks', sub: 'Cold drink', amount: 55, mood: 'excited' },
    { day: 10, cat: 'Tech', sub: 'Data', amount: 299, need: 'need', mode: 'netbanking' },
    { day: 11, cat: 'Food', sub: 'Zomato', amount: 320, need: 'want', merchant: 'Domino’s', mood: 'happy' },
    { day: 12, cat: 'Canteen', sub: 'Chai', amount: 25 },
    { day: 13, cat: 'Entertainment', sub: 'Movies', amount: 240, need: 'want', merchant: 'PVR', mood: 'excited' },
    { day: 14, cat: 'Snacks', sub: 'Chocolate', amount: 80, mood: 'guilty' },
    { day: 15, cat: 'Subscriptions', sub: 'Spotify', amount: 119, need: 'need', mode: 'netbanking' },
    { day: 16, cat: 'Canteen', sub: 'Lunch', amount: 85 },
    { day: 17, cat: 'Shopping', sub: 'Clothes', amount: 1200, need: 'want', merchant: 'Myntra', mood: 'happy' },
    { day: 18, cat: 'Fitness', sub: 'Gym', amount: 500, need: 'need', merchant: 'Cult.fit' },
    { day: 19, cat: 'Snacks', sub: 'Biscuits', amount: 30 },
    { day: 20, cat: 'Food', sub: 'Coffee', amount: 150, need: 'want', merchant: 'Starbucks', mood: 'happy' },
    { day: 21, cat: 'Canteen', sub: 'Lunch', amount: 90 },
    { day: 22, cat: 'Travel', sub: 'Auto', amount: 110, need: 'need' },
    { day: 23, cat: 'Entertainment', sub: 'Games', amount: 199, need: 'want', mood: 'stressed' },
    { day: 24, cat: 'Stationery', sub: 'Notebooks', amount: 120, need: 'need', merchant: 'Kishore Bazaar' },
    { day: 25, cat: 'Canteen', sub: 'Lunch', amount: 95 },
    { day: 26, cat: 'Snacks', sub: 'Juice', amount: 60, mood: 'neutral' },
    { day: 27, cat: 'Tech', sub: 'Recharge', amount: 199, need: 'need' },
    { day: 28, cat: 'Shopping', sub: 'Accessories', amount: 650, need: 'want', merchant: 'Amazon', mood: 'excited' },
    { day: 29, cat: 'Canteen', sub: 'Snacks', amount: 70 },
    { day: 30, cat: 'Medical', sub: 'Medicine', amount: 140, need: 'need', mood: 'tired' },
  ]
  const prevTx = prevSeeds.map((s) => mkPrev(s))

  // ----- Current month (up to today) -----
  const curSeeds: TSeed[] = [
    { day: 1, cat: 'Food', sub: 'Restaurant', amount: 380, need: 'want', merchant: 'Baba Bites', mood: 'happy' },
    { day: 1, cat: 'Canteen', sub: 'Lunch', amount: 90 },
    { day: 2, cat: 'Snacks', sub: 'Cold drink', amount: 55, mood: 'neutral' },
    { day: 2, cat: 'Transport', sub: 'Metro card', amount: 300, need: 'need' },
    { day: 3, cat: 'Canteen', sub: 'Breakfast', amount: 60 },
    { day: 3, cat: 'Entertainment', sub: 'Movies', amount: 250, need: 'want', merchant: 'PVR', mood: 'excited' },
  ]
  const curTx = curSeeds.map((s) => mkCur(s))

  return [...curTx, ...prevTx].sort((a, b) => b.date.localeCompare(a.date))
}

function seedGoals(): Goal[] {
  return [
    {
      id: uid('goal-'),
      name: 'Headphones',
      icon: 'headphones',
      color: '#22D3EE',
      target: 2500,
      deadline: null,
      createdAt: new Date().toISOString(),
      contributions: [
        { id: uid('gc-'), amount: 1000, date: todayISO() },
        { id: uid('gc-'), amount: 500, date: todayISO() },
      ],
    },
    {
      id: uid('goal-'),
      name: 'Emergency fund',
      icon: 'piggy-bank',
      color: '#34D399',
      target: 5000,
      deadline: null,
      createdAt: new Date().toISOString(),
      contributions: [
        { id: uid('gc-'), amount: 1500, date: todayISO() },
        { id: uid('gc-'), amount: 500, date: todayISO() },
      ],
    },
  ]
}

/**
 * Sample transactions + goals, scaled to a user's income so the demo story
 * stays believable (seed amounts assume a ₹8,000/month allowance).
 */
export function createSampleTransactions(categories: Category[], income: number): Transaction[] {
  const scale = income > 0 ? Math.max(0.4, Math.min(2.5, income / 8000)) : 1
  return seedTransactions(categories, scale)
}

export function createSampleGoals(): Goal[] {
  return seedGoals()
}

function seedDebts(): DebtEntry[] {
  const today = todayISO()
  return [
    {
      id: uid('debt-'),
      type: 'lent',
      personName: 'Rohan Sharma',
      amount: 240,
      category: 'Transport',
      description: 'Uber split from metro station',
      date: today,
      dueDate: null,
      status: 'pending',
      contactPhone: '+91 98765 43210',
      upiId: 'rohan@upi',
      settledAt: null,
      createdAt: new Date().toISOString(),
    },
    {
      id: uid('debt-'),
      type: 'lent',
      personName: 'Ananya Verma',
      amount: 350,
      category: 'Food',
      description: 'Domino’s pizza night split',
      date: today,
      dueDate: null,
      status: 'pending',
      contactPhone: '+91 91234 56789',
      upiId: 'ananya@oksbi',
      settledAt: null,
      createdAt: new Date().toISOString(),
    },
    {
      id: uid('debt-'),
      type: 'borrowed',
      personName: 'Kabir Mehta',
      amount: 150,
      category: 'Stationery',
      description: 'Lab manual printouts & binding',
      date: today,
      dueDate: null,
      status: 'pending',
      contactPhone: '+91 98111 22334',
      upiId: 'kabir@paytm',
      settledAt: null,
      createdAt: new Date().toISOString(),
    },
    {
      id: uid('debt-'),
      type: 'lent',
      personName: 'Tanmay Das',
      amount: 500,
      category: 'Entertainment',
      description: 'College fest pass ticket',
      date: today,
      dueDate: null,
      status: 'settled',
      contactPhone: '+91 99887 76655',
      upiId: 'tanmay@gpay',
      settledAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    },
  ]
}

export function createSampleDebts(): DebtEntry[] {
  return seedDebts()
}

export function createSeedData(): AppData {
  const categories = createDefaultCategories()
  const today = todayISO()

  const incomeSources: IncomeSource[] = [
    {
      id: uid('inc-'),
      name: 'Monthly pocket money',
      amount: 8000,
      frequency: 'monthly',
      receivedOn: today,
      active: true,
      note: 'From parents, 1st of every month',
      createdAt: new Date().toISOString(),
    },
    {
      id: uid('inc-'),
      name: 'Freelance · poster design',
      amount: 1200,
      frequency: 'one-time',
      receivedOn: today,
      active: true,
      note: 'College fest poster gig',
      createdAt: new Date().toISOString(),
    },
  ]

  return {
    version: 1,
    profile: {
      id: uid('usr-'),
      name: 'Aarav',
      avatarEmoji: '🫶',
      monthlyIncome: 8000,
      expectedFixedExpenses: 2000,
      savingsGoalMonthly: 1500,
      campus: 'IIIT Delhi',
      createdAt: new Date().toISOString(),
      onboardingCompleted: true,
      lastSeenAt: new Date().toISOString(),
    },
    incomeSources,
    transactions: seedTransactions(categories),
    categories,
    budgets: [
      { id: uid('bud-'), month: monthKey(new Date()), categoryId: null, amount: 8000 },
    ],
    goals: seedGoals(),
    savings: [
      { id: uid('sv-'), amount: 1500, date: today, note: 'Put aside for Diwali gifts', createdAt: new Date().toISOString() },
      { id: uid('sv-'), amount: 300, date: today, note: 'Round-up from chai runs', createdAt: new Date().toISOString() },
    ],
    debts: seedDebts(),
    preferences: {
      currency: '₹',
      accentId: 'emerald',
      coachingEnabled: true,
      notificationsEnabled: true,
      weekStartsOn: 1,
      campusMode: true,
      beforeYouBuyEnabled: true,
      dailyReminderTime: '21:00',
      quickLogPresets: [],
      recentQuickLogAmounts: [],
    },
    insights: [],
    dismissedInsightIds: [],
    onboardingCompletedAt: new Date().toISOString(),
  }
}
