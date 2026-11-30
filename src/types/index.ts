// ============================================================================
// Fiscora — core data model
// Every entity is designed to be AI-ready: stable ids, flat references and
// structured fields the analytics/coaching layer can read without guessing.
// ============================================================================

export type ID = string

export type Frequency = 'monthly' | 'weekly' | 'one-time' | 'recurring'

export type TransactionType = 'expense' | 'income'

export type PaymentMode = 'cash' | 'upi' | 'card' | 'netbanking' | 'wallet' | 'other'

export type NeedVsWant = 'need' | 'want' | 'mixed' | null

export type MoodTag =
  | 'happy'
  | 'neutral'
  | 'stressed'
  | 'excited'
  | 'tired'
  | 'guilty'
  | 'relieved'

export type InsightKind = 'warning' | 'positive' | 'suggestion' | 'info'

export type AccentId = 'emerald' | 'mint' | 'sky' | 'violet' | 'rose' | 'amber'

export type MoneyPersonalityId = 'planner' | 'balanced' | 'saver' | 'impulsive' | 'inconsistent'

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------
export interface UserProfile {
  id: ID
  name: string
  avatarEmoji: string
  monthlyIncome: number // primary monthly pocket money
  expectedFixedExpenses: number // rough fixed cost per month (rent, fees…)
  savingsGoalMonthly: number
  campus: string | null // e.g. "IIIT Delhi" — optional flavour
  createdAt: string // ISO
  onboardingCompleted: boolean
  lastSeenAt: string
}

// ---------------------------------------------------------------------------
// Income
// ---------------------------------------------------------------------------
export interface IncomeSource {
  id: ID
  name: string // e.g. "Monthly pocket money", "Freelance gig"
  amount: number
  frequency: Frequency
  receivedOn: string // ISO date (for one-time) or anchor date (for recurring)
  active: boolean
  note?: string
  createdAt: string
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
export interface Category {
  id: ID
  name: string
  icon: string // lucide icon key
  color: string // hex
  type: TransactionType
  builtIn: boolean
  subcategories: string[]
  defaultBudget?: number // suggested monthly budget cap (overall only uses profile)
}

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------
export interface Transaction {
  id: ID
  type: TransactionType
  amount: number
  categoryId: string
  subcategory?: string
  date: string // ISO date "YYYY-MM-DD"
  time: string // "HH:mm"
  note?: string
  merchant?: string
  paymentMode: PaymentMode
  needVsWant: NeedVsWant
  mood?: MoodTag
  tags: string[]
  recurring: boolean
  goalId?: string | null // when a spend/contribution is linked to a goal bucket
  createdAt: string
}

// ---------------------------------------------------------------------------
// Budgets
// ---------------------------------------------------------------------------
export interface Budget {
  id: ID
  month: string // "YYYY-MM"
  categoryId: ID | null // null => overall monthly budget
  amount: number
}

// ---------------------------------------------------------------------------
// Goals
// ---------------------------------------------------------------------------
export interface GoalContribution {
  id: ID
  amount: number
  date: string // ISO
  transactionId?: string
}

export interface Goal {
  id: ID
  name: string
  icon: string
  color: string
  target: number
  deadline?: string | null // ISO
  createdAt: string
  contributions: GoalContribution[]
}

// ---------------------------------------------------------------------------
// Savings — a simple money-set-aside ledger. Entries are manual deposits; the
// "saved from last month" figure is derived from the transaction set rather
// than stored, so it can never drift from the actual ledger.
// ---------------------------------------------------------------------------
export interface SavingsEntry {
  id: ID
  amount: number
  date: string // ISO date "YYYY-MM-DD" — month derived via date.slice(0, 7)
  note?: string
  createdAt: string
}

// ---------------------------------------------------------------------------
// Peer Debts & Splits — "Who Owes Who" (Khata / IOUs)
// ---------------------------------------------------------------------------
export type DebtType = 'lent' | 'borrowed' // 'lent' = They owe me; 'borrowed' = I owe them
export type DebtStatus = 'pending' | 'settled'

export interface DebtEntry {
  id: ID
  type: DebtType
  personName: string
  amount: number
  settledAmount?: number
  category?: string
  description: string
  date: string // ISO "YYYY-MM-DD"
  dueDate?: string | null
  status: DebtStatus
  contactPhone?: string
  upiId?: string
  settledAt?: string | null
  createdAt: string
}

// ---------------------------------------------------------------------------
// Preferences
// ---------------------------------------------------------------------------
export interface QuickLogPreset {
  id: string
  label: string
  amount: number
  categoryId: string
  subcategory: string
  icon: string
  color: string
  paymentMode: PaymentMode
  needVsWant: NeedVsWant
  mood?: MoodTag
}

export interface Preferences {
  currency: string // "₹" default — student currency symbol
  accentId: AccentId
  coachingEnabled: boolean
  notificationsEnabled: boolean
  weekStartsOn: 0 | 1
  campusMode: boolean
  beforeYouBuyEnabled: boolean
  dailyReminderTime: string | null
  quickLogPresets: QuickLogPreset[] // one-tap expense buttons
  recentQuickLogAmounts: number[] // last N amounts for quick-pick
}

// ---------------------------------------------------------------------------
// Insights & coaching
// ---------------------------------------------------------------------------
export interface Insight {
  id: ID
  kind: InsightKind
  title: string
  message: string
  categoryId?: ID
  date: string
  read: boolean
  pinned: boolean
}

export interface HabitScore {
  month: string // "YYYY-MM"
  loggingConsistency: number // 0-100
  needVsWantBalance: number // 0-100 (higher = more needs logged consciously)
  noSpendDays: number
  lowSpendDays: number
  overspendDays: number
  score: number // 0-100 composite
}

// ---------------------------------------------------------------------------
// Derived / report shapes
// ---------------------------------------------------------------------------
export interface ReportData {
  month: string // "YYYY-MM"
  monthLabel: string
  totalIncome: number
  totalExpenses: number
  remaining: number
  savingsRate: number // 0-100
  topCategories: { category: Category; amount: number; pct: number }[]
  bottomCategories: { category: Category; amount: number; pct: number }[]
  biggestDay: { date: string; amount: number } | null
  highestWeek: { label: string; amount: number } | null
  overspentCategories: { category: Category; spent: number; budget: number }[]
  patterns: string[]
  habitScore: HabitScore
  advice: string[]
  personality: { id: MoneyPersonalityId; title: string; iconKey: string; blurb: string }
}

// ---------------------------------------------------------------------------
// Persisted app state shape
// ---------------------------------------------------------------------------
export interface AppData {
  version: number
  profile: UserProfile | null
  incomeSources: IncomeSource[]
  transactions: Transaction[]
  categories: Category[]
  budgets: Budget[]
  goals: Goal[]
  savings: SavingsEntry[]
  debts: DebtEntry[]
  preferences: Preferences
  insights: Insight[]
  dismissedInsightIds: string[]
  onboardingCompletedAt: string | null
}

// ---------------------------------------------------------------------------
// Misc option lists (shared constants)
// ---------------------------------------------------------------------------
export const PAYMENT_MODES: { id: PaymentMode; label: string }[] = [
  { id: 'upi', label: 'UPI' },
  { id: 'cash', label: 'Cash' },
  { id: 'card', label: 'Card' },
  { id: 'wallet', label: 'Wallet' },
  { id: 'netbanking', label: 'Net banking' },
  { id: 'other', label: 'Other' },
]

export const MOODS: { id: MoodTag; label: string; emoji: string }[] = [
  { id: 'happy', label: 'Happy', emoji: '😊' },
  { id: 'excited', label: 'Excited', emoji: '🤩' },
  { id: 'neutral', label: 'Neutral', emoji: '😌' },
  { id: 'relieved', label: 'Relieved', emoji: '😮‍💨' },
  { id: 'tired', label: 'Tired', emoji: '😪' },
  { id: 'stressed', label: 'Stressed', emoji: '😰' },
  { id: 'guilty', label: 'Guilty', emoji: '😬' },
]

export const NEED_VS_WANT: { id: NonNullable<NeedVsWant>; label: string; hint: string }[] = [
  { id: 'need', label: 'Need', hint: 'Had to have it' },
  { id: 'want', label: 'Want', hint: 'Wanted it' },
  { id: 'mixed', label: 'Mixed', hint: 'Kinda both' },
]

export const CURRENCIES = ['₹', '$', '€', '£', '¥', '₦', '₨', 'AED'] as const
