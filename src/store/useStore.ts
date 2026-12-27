import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type {
  AppData,
  Category,
  DebtEntry,
  Goal,
  GoalContribution,
  IncomeSource,
  Insight,
  Preferences,
  QuickLogPreset,
  Transaction,
  UserProfile,
} from '../types'
import { createDefaultCategories } from '../data/categories'
import { createSeedData, createSampleTransactions, createSampleGoals, createSampleDebts } from '../data/seed'
import { uid } from '../utils/id'
import { generateInsights, dedupeInsights } from '../utils/insights'
import { monthKey, todayISO, nowTime, daysInMonth } from '../utils/date'
import { loadUserData, saveUserData, deleteUserData } from '../lib/firestore'
import { fetchExchangeRate, roundMoney } from '../utils/currency'
import { auth } from '../lib/firebase'
import {
  sanitizeAppData,
  sanitizeHexColor,
  sanitizeNonNegativeAmount,
  sanitizePhone,
  sanitizePositiveAmount,
  sanitizeText,
  sanitizeUpiId,
} from '../utils/security'

// ---------------------------------------------------------------------------
// Global store — single source of truth for all Fiscora data, persisted to
// localStorage. Kept intentionally flat so analytics, reports and the future
// AI layer can read state without indirection.
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'fiscora.v1'

interface FiscoraState extends AppData {
  hydrated: boolean
  // onboarding
  completeOnboarding: (profile: Partial<UserProfile>, prefs: Partial<Preferences>) => void
  skipOnboarding: () => void
  // profile / prefs
  updateProfile: (patch: Partial<UserProfile>) => void
  updatePreferences: (patch: Partial<Preferences>) => void
  // transactions
  addTransaction: (t: Omit<Transaction, 'id' | 'createdAt'>) => Transaction
  quickLog: (preset: QuickLogPreset) => Transaction
  pushRecentAmount: (amount: number) => void
  updateTransaction: (id: string, patch: Partial<Transaction>) => void
  deleteTransaction: (id: string) => void
  // income
  addIncomeSource: (s: Omit<IncomeSource, 'id' | 'createdAt'>) => void
  updateIncomeSource: (id: string, patch: Partial<IncomeSource>) => void
  deleteIncomeSource: (id: string) => void
  // categories
  addCategory: (c: Omit<Category, 'id'>) => void
  updateCategory: (id: string, patch: Partial<Category>) => void
  deleteCategory: (id: string) => void
  // budgets
  setBudget: (month: string, categoryId: ID | null, amount: number) => void
  // goals
  addGoal: (g: Omit<Goal, 'id' | 'createdAt' | 'contributions'>) => void
  updateGoal: (id: string, patch: Partial<Goal>) => void
  deleteGoal: (id: string) => void
  addGoalContribution: (goalId: string, amount: number) => GoalContribution
  // savings
  addSavingsEntry: (amount: number, note?: string) => void
  deleteSavingsEntry: (id: string) => void
  // debts
  addDebt: (entry: Omit<DebtEntry, 'id' | 'createdAt' | 'status'>) => DebtEntry
  updateDebt: (id: string, patch: Partial<DebtEntry>) => void
  settleDebt: (id: string) => void
  deleteDebt: (id: string) => void
  // insights
  regenerateInsights: () => void
  dismissInsight: (id: string) => void
  markInsightsRead: () => void
  // lifecycle
  resetApp: (seed: boolean) => void
  clearAllData: () => void
  loadSampleData: () => void
  // currency conversion
  convertCurrency: (fromSymbol: string, toSymbol: string) => Promise<void>
  // firestore sync
  applyRemoteData: (data: AppData | null) => boolean
  loadFromFirestore: (uid: string) => Promise<boolean>
  saveToFirestore: (uid: string) => Promise<void>
  deleteAccountData: (uid: string) => Promise<void>
}

type ID = string

function refreshInsights(state: FiscoraState): Insight[] {
  const profile = state.profile
  const month = monthKey(new Date())
  const overallBudget = state.budgets.find((b) => b.month === month && b.categoryId === null)
  const budget = overallBudget?.amount ?? profile?.monthlyIncome ?? 0
  const dailyBudget = budget / daysInMonth(month)
  const next = generateInsights({
    transactions: state.transactions,
    categories: state.categories,
    month,
    currency: state.preferences.currency,
    dailyBudget,
    monthBudget: budget,
    coachingEnabled: state.preferences.coachingEnabled,
  })
  // keep pinned insights, drop stale ones from previous months
  const kept = dedupeInsights(state.insights).filter((i) => i.pinned)
  return [...next, ...kept]
}

const emptyData = (): AppData => ({
  version: 1,
  profile: null,
  incomeSources: [],
  transactions: [],
  categories: createDefaultCategories(),
  budgets: [],
  goals: [],
  savings: [],
  debts: [],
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
  onboardingCompletedAt: null,
})

export const useStore = create<FiscoraState>()(
  persist(
    (set, get) => ({
      ...emptyData(),
      hydrated: false,

      completeOnboarding: (profilePatch, prefsPatch) => {
        const profile: UserProfile = {
          id: uid('usr-'),
          name: sanitizeText(profilePatch.name, 60) || 'Friend',
          avatarEmoji: profilePatch.avatarEmoji ?? '🫶',
          monthlyIncome: sanitizeNonNegativeAmount(profilePatch.monthlyIncome),
          expectedFixedExpenses: sanitizeNonNegativeAmount(profilePatch.expectedFixedExpenses),
          savingsGoalMonthly: sanitizeNonNegativeAmount(profilePatch.savingsGoalMonthly),
          campus: profilePatch.campus ? sanitizeText(profilePatch.campus, 80) || null : null,
          createdAt: new Date().toISOString(),
          onboardingCompleted: true,
          lastSeenAt: new Date().toISOString(),
        }
        const incomeSources = profile.monthlyIncome > 0 ? [
          {
            id: uid('inc-'),
            name: 'Monthly pocket money',
            amount: profile.monthlyIncome,
            frequency: 'monthly' as const,
            receivedOn: todayISO(),
            active: true,
            note: 'Primary income',
            createdAt: new Date().toISOString(),
          },
        ] : []

        const prefs = { ...get().preferences, ...prefsPatch }
        set((s) => ({
          profile,
          incomeSources: [...s.incomeSources, ...incomeSources],
          budgets: profile.monthlyIncome > 0
            ? [{ id: uid('bud-'), month: monthKey(new Date()), categoryId: null, amount: profile.monthlyIncome }]
            : s.budgets,
          preferences: prefs,
          onboardingCompletedAt: new Date().toISOString(),
        }))
        get().regenerateInsights()

        const currentUid = auth.currentUser?.uid
        if (currentUid) {
          get().saveToFirestore(currentUid)
        }
      },

      skipOnboarding: () => {
        set((s) => ({
          onboardingCompletedAt: new Date().toISOString(),
          profile: s.profile ?? {
            id: uid('usr-'),
            name: 'Friend',
            avatarEmoji: '🫶',
            monthlyIncome: 0,
            expectedFixedExpenses: 0,
            savingsGoalMonthly: 0,
            campus: null,
            createdAt: new Date().toISOString(),
            onboardingCompleted: false,
            lastSeenAt: new Date().toISOString(),
          },
        }))

        const currentUid = auth.currentUser?.uid
        if (currentUid) {
          get().saveToFirestore(currentUid)
        }
      },

      updateProfile: (patch) =>
        set((s) => ({
          profile: s.profile
            ? {
                ...s.profile,
                ...patch,
                name: patch.name !== undefined ? sanitizeText(patch.name, 60) || s.profile.name : s.profile.name,
                campus: patch.campus !== undefined ? (patch.campus ? sanitizeText(patch.campus, 80) || null : null) : s.profile.campus,
                monthlyIncome: patch.monthlyIncome !== undefined ? sanitizeNonNegativeAmount(patch.monthlyIncome) : s.profile.monthlyIncome,
                expectedFixedExpenses: patch.expectedFixedExpenses !== undefined ? sanitizeNonNegativeAmount(patch.expectedFixedExpenses) : s.profile.expectedFixedExpenses,
                savingsGoalMonthly: patch.savingsGoalMonthly !== undefined ? sanitizeNonNegativeAmount(patch.savingsGoalMonthly) : s.profile.savingsGoalMonthly,
                lastSeenAt: new Date().toISOString(),
              }
            : s.profile,
        })),

      updatePreferences: (patch) => {
        set((s) => ({ preferences: { ...s.preferences, ...patch } }))
        get().regenerateInsights()
      },

      addTransaction: (t) => {
        const cleanAmount = Math.max(0.01, sanitizePositiveAmount(t.amount))
        const tx: Transaction = {
          ...t,
          amount: cleanAmount,
          note: t.note ? sanitizeText(t.note, 200) : undefined,
          merchant: t.merchant ? sanitizeText(t.merchant, 80) : undefined,
          subcategory: t.subcategory ? sanitizeText(t.subcategory, 60) : undefined,
          id: uid('tx-'),
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ transactions: [tx, ...s.transactions] }))
        // Remember the amount for one-tap quick-pick later.
        get().pushRecentAmount(tx.amount)
        get().regenerateInsights()
        return tx
      },

      quickLog: (preset) => {
        const tx = get().addTransaction({
          type: 'expense',
          amount: preset.amount,
          categoryId: preset.categoryId,
          subcategory: preset.subcategory,
          date: todayISO(),
          time: nowTime(),
          paymentMode: preset.paymentMode,
          needVsWant: preset.needVsWant,
          mood: preset.mood,
          tags: ['quick'],
          recurring: false,
        })
        return tx
      },

      pushRecentAmount: (amount: number) => {
        set((s) => {
          const recent = s.preferences.recentQuickLogAmounts || []
          const next = [amount, ...recent.filter((a) => a !== amount)].slice(0, 6)
          return { preferences: { ...s.preferences, recentQuickLogAmounts: next } }
        })
      },

      updateTransaction: (id, patch) => {
        const cleanPatch = { ...patch }
        if (cleanPatch.amount !== undefined) {
          const amt = sanitizePositiveAmount(cleanPatch.amount)
          if (amt <= 0) return
          cleanPatch.amount = amt
        }
        if (cleanPatch.note !== undefined) cleanPatch.note = sanitizeText(cleanPatch.note, 200) || undefined
        if (cleanPatch.merchant !== undefined) cleanPatch.merchant = sanitizeText(cleanPatch.merchant, 80) || undefined
        set((s) => ({
          transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...cleanPatch } : t)),
        }))
        get().regenerateInsights()
      },

      deleteTransaction: (id) => {
        set((s) => ({ transactions: s.transactions.filter((t) => t.id !== id) }))
        get().regenerateInsights()
      },

      addIncomeSource: (s) =>
        set((state) => ({
          incomeSources: [...state.incomeSources, { ...s, id: uid('inc-'), createdAt: new Date().toISOString() }],
        })),

      updateIncomeSource: (id, patch) =>
        set((s) => ({ incomeSources: s.incomeSources.map((i) => (i.id === id ? { ...i, ...patch } : i)) })),

      deleteIncomeSource: (id) =>
        set((s) => ({ incomeSources: s.incomeSources.filter((i) => i.id !== id) })),

      addCategory: (c) =>
        set((s) => ({
          categories: [
            ...s.categories,
            {
              ...c,
              name: sanitizeText(c.name, 40) || 'Category',
              color: sanitizeHexColor(c.color),
              id: uid('cat-'),
              builtIn: false,
            },
          ],
        })),

      updateCategory: (id, patch) =>
        set((s) => ({
          categories: s.categories.map((c) =>
            c.id === id
              ? {
                  ...c,
                  ...patch,
                  name: patch.name !== undefined ? sanitizeText(patch.name, 40) || c.name : c.name,
                  color: patch.color !== undefined ? sanitizeHexColor(patch.color, c.color) : c.color,
                }
              : c,
          ),
        })),

      deleteCategory: (id) =>
        set((s) => ({ categories: s.categories.filter((c) => c.id !== id) })),

      setBudget: (month, categoryId, amount) => {
        const cleanAmount = sanitizeNonNegativeAmount(amount)
        set((s) => {
          const exists = s.budgets.some((b) => b.month === month && b.categoryId === categoryId)
          const budgets = exists
            ? s.budgets.map((b) => (b.month === month && b.categoryId === categoryId ? { ...b, amount: cleanAmount } : b))
            : [...s.budgets, { id: uid('bud-'), month, categoryId, amount: cleanAmount }]
          return { budgets }
        })
        get().regenerateInsights()
      },

      addGoal: (g) => {
        const cleanTarget = sanitizePositiveAmount(g.target)
        if (cleanTarget <= 0) return
        set((s) => ({
          goals: [
            ...s.goals,
            {
              ...g,
              name: sanitizeText(g.name, 80) || 'Goal',
              target: cleanTarget,
              id: uid('goal-'),
              createdAt: new Date().toISOString(),
              contributions: [],
            },
          ],
        }))
      },

      updateGoal: (id, patch) =>
        set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) })),

      deleteGoal: (id) =>
        set((s) => {
          const goal = s.goals.find((g) => g.id === id)
          if (!goal) return {}
          // Auto-logged expense transactions for this goal's top-ups. Prefer the
          // explicit transactionId link; fall back to the "savings" signature for
          // contributions created before the link existed.
          const linkedTxIds = new Set(
            goal.contributions.map((c) => c.transactionId).filter((txId): txId is string => Boolean(txId)),
          )
          const isContributionTx = (t: Transaction) =>
            linkedTxIds.has(t.id) ||
            (t.goalId === id && t.type === 'expense' && t.subcategory === 'Savings' && t.tags?.includes('savings'))
          return {
            goals: s.goals.filter((g) => g.id !== id),
            // Refund the topped-up money: removing these expenses returns it to
            // the total and drops the entries from the transaction list.
            transactions: s.transactions.filter((t) => !isContributionTx(t)),
          }
        }),

      addGoalContribution: (goalId, amount) => {
        const cleanAmount = sanitizePositiveAmount(amount)
        const targetGoal = get().goals.find((g) => g.id === goalId)
        if (cleanAmount <= 0 || !targetGoal) {
          return { id: '', amount: 0, date: todayISO() }
        }
        const txId = uid('tx-')
        const contribution: GoalContribution = { id: uid('gc-'), amount: cleanAmount, date: todayISO(), transactionId: txId }
        set((s) => ({
          goals: s.goals.map((g) =>
            g.id === goalId
              ? { ...g, contributions: [...g.contributions, contribution] }
              : g,
          ),
          // contributions also count as an expense transaction so the ledger stays honest
          transactions: [
            {
              id: txId,
              type: 'expense',
              amount: cleanAmount,
              categoryId: s.categories.find((c) => c.name === 'Misc')?.id ?? s.categories[0]?.id ?? 'misc',
              subcategory: 'Savings',
              date: todayISO(),
              time: nowTime(),
              note: `Saved toward "${sanitizeText(targetGoal.name, 60)}"`,
              paymentMode: 'other',
              needVsWant: 'need',
              tags: ['savings'],
              recurring: false,
              goalId,
              createdAt: new Date().toISOString(),
            },
            ...s.transactions,
          ],
        }))
        get().regenerateInsights()
        return contribution
      },

      addSavingsEntry: (amount, note) => {
        const cleanAmount = sanitizePositiveAmount(amount)
        if (cleanAmount <= 0) return
        set((s) => ({
          savings: [
            {
              id: uid('sv-'),
              amount: cleanAmount,
              date: todayISO(),
              note: sanitizeText(note, 160) || undefined,
              createdAt: new Date().toISOString(),
            },
            ...s.savings,
          ],
        }))
      },

      deleteSavingsEntry: (id) =>
        set((s) => ({ savings: s.savings.filter((e) => e.id !== id) })),

      addDebt: (entry) => {
        const cleanAmount = Math.max(0.01, sanitizePositiveAmount(entry.amount))
        const debt: DebtEntry = {
          ...entry,
          personName: sanitizeText(entry.personName, 80) || 'Friend',
          description: sanitizeText(entry.description, 160),
          category: sanitizeText(entry.category, 60) || 'Other',
          upiId: entry.upiId ? sanitizeUpiId(entry.upiId) || undefined : undefined,
          contactPhone: entry.contactPhone ? sanitizePhone(entry.contactPhone) || undefined : undefined,
          id: uid('debt-'),
          amount: cleanAmount,
          status: 'pending',
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ debts: [debt, ...(s.debts || [])] }))
        return debt
      },

      updateDebt: (id, patch) => {
        const cleanPatch = { ...patch }
        if (cleanPatch.amount !== undefined) {
          const amt = sanitizePositiveAmount(cleanPatch.amount)
          if (amt <= 0) return
          cleanPatch.amount = amt
        }
        if (cleanPatch.personName !== undefined) cleanPatch.personName = sanitizeText(cleanPatch.personName, 80) || 'Friend'
        if (cleanPatch.description !== undefined) cleanPatch.description = sanitizeText(cleanPatch.description, 160)
        if (cleanPatch.upiId !== undefined) cleanPatch.upiId = sanitizeUpiId(cleanPatch.upiId) || undefined
        if (cleanPatch.contactPhone !== undefined) cleanPatch.contactPhone = sanitizePhone(cleanPatch.contactPhone) || undefined
        set((s) => ({
          debts: (s.debts || []).map((d) => (d.id === id ? { ...d, ...cleanPatch } : d)),
        }))
      },

      settleDebt: (id) =>
        set((s) => ({
          debts: (s.debts || []).map((d) =>
            d.id === id && d.status !== 'settled'
              ? {
                  ...d,
                  status: 'settled',
                  settledAt: new Date().toISOString(),
                  settledAmount: d.amount,
                }
              : d,
          ),
        })),

      deleteDebt: (id) =>
        set((s) => ({ debts: (s.debts || []).filter((d) => d.id !== id) })),

      regenerateInsights: () => set((s) => ({ insights: refreshInsights(s) })),

      dismissInsight: (id) => {
        set((s) => ({
          insights: s.insights.map((i) => (i.id === id ? { ...i, read: true } : i)),
          dismissedInsightIds: [...s.dismissedInsightIds, id],
        }))
      },

      markInsightsRead: () =>
        set((s) => ({ insights: s.insights.map((i) => ({ ...i, read: true })) })),

      resetApp: (seed) => {
        const base = seed ? createSeedData() : emptyData()
        set({ ...base, insights: [], dismissedInsightIds: [] })
        if (base.profile) get().regenerateInsights()
      },

      clearAllData: () => {
        const current = get()
        set({
          ...emptyData(),
          // Preserve profile and onboarding status — only wipe financial data
          profile: current.profile,
          onboardingCompletedAt: current.onboardingCompletedAt,
          preferences: current.preferences,
        })
      },

      loadSampleData: () => {
        const s = get()
        const income = s.profile?.monthlyIncome || 8000
        const month = monthKey(new Date())
        set({
          incomeSources: s.incomeSources.length > 0
            ? s.incomeSources
            : [
                {
                  id: uid('inc-'),
                  name: 'Monthly pocket money',
                  amount: income,
                  frequency: 'monthly',
                  receivedOn: `${month}-01`,
                  active: true,
                  note: 'Sample allowance',
                  createdAt: new Date().toISOString(),
                },
              ],
          transactions: createSampleTransactions(s.categories, income),
          goals: createSampleGoals(),
          budgets: [{ id: uid('bud-'), month, categoryId: null, amount: income }],
          debts: createSampleDebts(),
          insights: [],
          dismissedInsightIds: [],
        })
        get().regenerateInsights()
      },

      // ---- Currency conversion ----
      convertCurrency: async (fromSymbol: string, toSymbol: string) => {
        if (fromSymbol === toSymbol) return
        const rate = await fetchExchangeRate(fromSymbol, toSymbol)
        const cv = (n: number) => roundMoney(n * rate)
        set((s) => ({
          preferences: { ...s.preferences, currency: toSymbol },
          transactions: s.transactions.map((t) => ({ ...t, amount: cv(t.amount) })),
          incomeSources: s.incomeSources.map((i) => ({ ...i, amount: cv(i.amount) })),
          budgets: s.budgets.map((b) => ({ ...b, amount: cv(b.amount) })),
          goals: s.goals.map((g) => ({
            ...g,
            target: cv(g.target),
            contributions: g.contributions.map((c) => ({ ...c, amount: cv(c.amount) })),
          })),
          savings: s.savings.map((sv) => ({ ...sv, amount: cv(sv.amount) })),
          debts: (s.debts || []).map((d) => ({
            ...d,
            amount: cv(d.amount),
            settledAmount: d.settledAmount ? cv(d.settledAmount) : undefined,
          })),
          profile: s.profile
            ? {
                ...s.profile,
                monthlyIncome: cv(s.profile.monthlyIncome),
                savingsGoalMonthly: cv(s.profile.savingsGoalMonthly),
                expectedFixedExpenses: cv(s.profile.expectedFixedExpenses),
              }
            : null,
        }))
        get().regenerateInsights()
      },

      // ---- Firestore sync ----
      applyRemoteData: (data: AppData | null) => {
        if (!data) return false
        const safeRemote = sanitizeAppData(data, todayISO())
        if (safeRemote.onboardingCompletedAt) {
          const merged = { ...emptyData(), ...safeRemote }
          // Remove orphaned auto-logged contribution expenses for goals that
          // were deleted before the fix that refunds them on delete.
          const goalIds = new Set(merged.goals.map((g) => g.id))
          merged.transactions = (merged.transactions || []).filter((t) => {
            if (!t.goalId || goalIds.has(t.goalId)) return true
            return !(t.type === 'expense' && t.subcategory === 'Savings' && t.tags?.includes('savings'))
          })
          set(merged)
          get().regenerateInsights()
          return true
        }
        return false
      },

      loadFromFirestore: async (uid: string) => {
        try {
          const data = await loadUserData(uid)
          if (data) {
            return get().applyRemoteData(data)
          }
          return false
        } catch (e) {
          console.error('[Fiscora] Failed to load from Firestore:', e)
          return false
        }
      },

      saveToFirestore: async (uid: string) => {
        try {
          const s = get()
          // Only save the AppData fields, not actions or hydrated
          const data: AppData = {
            version: s.version,
            profile: s.profile,
            incomeSources: s.incomeSources,
            transactions: s.transactions,
            categories: s.categories,
            budgets: s.budgets,
            goals: s.goals,
            savings: s.savings,
            debts: s.debts || [],
            preferences: s.preferences,
            insights: s.insights,
            dismissedInsightIds: s.dismissedInsightIds,
            onboardingCompletedAt: s.onboardingCompletedAt,
          }
          await saveUserData(uid, data)
        } catch (e) {
          console.error('[Fiscora] Failed to save to Firestore:', e)
        }
      },

      deleteAccountData: async (uid: string) => {
        try {
          await deleteUserData(uid)
          set({ ...emptyData() })
          localStorage.removeItem(STORAGE_KEY)
        } catch (e) {
          console.error('[Fiscora] Failed to delete account data:', e)
        }
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      version: 2,
      migrate: (persisted, version) => {
        try {
          const p = sanitizeAppData(persisted, todayISO())
          const base = emptyData()
          const data: AppData = {
            ...base,
            ...p,
            goals: Array.isArray(p?.goals) ? p.goals : base.goals,
            transactions: Array.isArray(p?.transactions) ? p.transactions : base.transactions,
            incomeSources: Array.isArray(p?.incomeSources) ? p.incomeSources : base.incomeSources,
            categories: Array.isArray(p?.categories) && p.categories.length > 0 ? p.categories : base.categories,
            budgets: Array.isArray(p?.budgets) ? p.budgets : base.budgets,
            savings: Array.isArray(p?.savings) ? p.savings : base.savings,
            debts: Array.isArray(p?.debts) ? p.debts : (p ? [] : base.debts),
            preferences: { ...base.preferences, ...p?.preferences },
          }
          if (version < 2) {
            const goalIds = new Set(data.goals.map((g) => g.id))
            data.transactions = data.transactions.filter((t) => {
              if (!t.goalId || goalIds.has(t.goalId)) return true
              return !(t.type === 'expense' && t.subcategory === 'Savings' && t.tags?.includes('savings'))
            })
          }
          return data
        } catch (e) {
          console.error('[Fiscora] Migration error, resetting to clean data:', e)
          return emptyData()
        }
      },
      onRehydrateStorage: () => (state, error) => {
        if (error) console.error('[Fiscora] Rehydration error:', error)
        if (state) (state as FiscoraState).hydrated = true
        else useStore.setState({ hydrated: true })
      },
    },
  ),
)

// Safety fallback: ensure hydrated is ALWAYS set to true within 1.5s
if (typeof window !== 'undefined') {
  setTimeout(() => {
    if (!useStore.getState().hydrated) {
      useStore.setState({ hydrated: true })
    }
  }, 1500)
}

// ---------------------------------------------------------------------------
// Cross-Tab Real-Time Synchronization (0ms Latency)
// Instantly synchronizes transactions, budgets, and burnout states across tabs
// ---------------------------------------------------------------------------
if (typeof window !== 'undefined') {
  let isBroadcasting = false
  let channel: BroadcastChannel | null = null

  try {
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel('fiscora_sync_hub')
      channel.onmessage = (event) => {
        if (event.data?.type === 'TAB_MUTATION' && event.data?.payload) {
          isBroadcasting = true
          useStore.getState().applyRemoteData(event.data.payload)
          isBroadcasting = false
        }
      }
    }
  } catch (e) {
    console.warn('[Fiscora] BroadcastChannel not supported:', e)
  }

  // Storage event listener fallback (fires on other tabs when localStorage is written)
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY && event.newValue) {
      try {
        const parsed = JSON.parse(event.newValue)
        const remoteState = parsed.state || parsed
        if (remoteState && remoteState.onboardingCompletedAt) {
          isBroadcasting = true
          useStore.getState().applyRemoteData(remoteState)
          isBroadcasting = false
        }
      } catch (err) {
        console.error('[Fiscora] Storage cross-tab parse error:', err)
      }
    }
  })

  // Broadcast state changes made in this tab to all peer tabs
  useStore.subscribe((state) => {
    if (isBroadcasting || !state.hydrated || !state.onboardingCompletedAt) return
    if (channel) {
      try {
        const {
          hydrated,
          completeOnboarding, skipOnboarding, updateProfile, updatePreferences,
          addTransaction, quickLog, pushRecentAmount, updateTransaction, deleteTransaction,
          addIncomeSource, updateIncomeSource, deleteIncomeSource,
          addCategory, updateCategory, deleteCategory, setBudget,
          addGoal, updateGoal, deleteGoal, addGoalContribution,
          addSavingsEntry, deleteSavingsEntry,
          addDebt, updateDebt, settleDebt, deleteDebt,
          regenerateInsights, dismissInsight, markInsightsRead,
          resetApp, clearAllData, loadSampleData, convertCurrency,
          applyRemoteData, loadFromFirestore, saveToFirestore, deleteAccountData,
          ...dataPayload
        } = state
        channel.postMessage({ type: 'TAB_MUTATION', payload: dataPayload })
      } catch (e) {
        // ignore clone error
      }
    }
  })
}

// Convenience: touch "last seen" on app start (runs once per session).
export function touchLastSeen() {
  const s = useStore.getState()
  if (s.profile) useStore.getState().updateProfile({})
}
