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
import { money } from '../utils/money'
import { loadUserData, saveUserData, deleteUserData } from '../lib/firestore'
import { fetchExchangeRate, roundMoney } from '../utils/currency'
import { auth } from '../lib/firebase'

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
          name: profilePatch.name?.trim() || 'Friend',
          avatarEmoji: profilePatch.avatarEmoji ?? '🫶',
          monthlyIncome: profilePatch.monthlyIncome ?? 0,
          expectedFixedExpenses: profilePatch.expectedFixedExpenses ?? 0,
          savingsGoalMonthly: profilePatch.savingsGoalMonthly ?? 0,
          campus: profilePatch.campus ?? null,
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
        set((s) => ({ profile: s.profile ? { ...s.profile, ...patch, lastSeenAt: new Date().toISOString() } : s.profile })),

      updatePreferences: (patch) => {
        set((s) => ({ preferences: { ...s.preferences, ...patch } }))
        get().regenerateInsights()
      },

      addTransaction: (t) => {
        const tx: Transaction = { ...t, id: uid('tx-'), createdAt: new Date().toISOString() }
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
        set((s) => ({
          transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)),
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

      addCategory: (c) => set((s) => ({ categories: [...s.categories, { ...c, id: uid('cat-'), builtIn: false }] })),

      updateCategory: (id, patch) =>
        set((s) => ({ categories: s.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),

      deleteCategory: (id) =>
        set((s) => ({ categories: s.categories.filter((c) => c.id !== id) })),

      setBudget: (month, categoryId, amount) => {
        set((s) => {
          const exists = s.budgets.some((b) => b.month === month && b.categoryId === categoryId)
          const budgets = exists
            ? s.budgets.map((b) => (b.month === month && b.categoryId === categoryId ? { ...b, amount } : b))
            : [...s.budgets, { id: uid('bud-'), month, categoryId, amount }]
          return { budgets }
        })
        get().regenerateInsights()
      },

      addGoal: (g) =>
        set((s) => ({
          goals: [
            ...s.goals,
            { ...g, id: uid('goal-'), createdAt: new Date().toISOString(), contributions: [] },
          ],
        })),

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
        const txId = uid('tx-')
        const contribution: GoalContribution = { id: uid('gc-'), amount, date: todayISO(), transactionId: txId }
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
              amount,
              categoryId: s.categories.find((c) => c.name === 'Misc')?.id ?? s.categories[0]?.id ?? 'misc',
              subcategory: 'Savings',
              date: todayISO(),
              time: nowTime(),
              note: `Saved toward "${s.goals.find((g) => g.id === goalId)?.name}"`,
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

      addSavingsEntry: (amount, note) =>
        set((s) => ({
          savings: [
            {
              id: uid('sv-'),
              amount: money(amount),
              date: todayISO(),
              note: note?.trim() ? note.trim() : undefined,
              createdAt: new Date().toISOString(),
            },
            ...s.savings,
          ],
        })),

      deleteSavingsEntry: (id) =>
        set((s) => ({ savings: s.savings.filter((e) => e.id !== id) })),

      addDebt: (entry) => {
        const debt: DebtEntry = {
          ...entry,
          id: uid('debt-'),
          amount: money(entry.amount),
          status: 'pending',
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ debts: [debt, ...(s.debts || [])] }))
        return debt
      },

      updateDebt: (id, patch) =>
        set((s) => ({
          debts: (s.debts || []).map((d) => (d.id === id ? { ...d, ...patch } : d)),
        })),

      settleDebt: (id) =>
        set((s) => ({
          debts: (s.debts || []).map((d) =>
            d.id === id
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
        const income = s.profile?.monthlyIncome ?? 8000
        const month = monthKey(new Date())
        set({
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
        if (data.onboardingCompletedAt) {
          const merged = { ...emptyData(), ...data }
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
          const p = persisted as Partial<AppData> | undefined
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
