import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Bell,
  CreditCard,
  Database,
  Download,
  LogOut,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react'
import { useStore } from '../store/useStore'
import {
  signOut,
  deleteUser,
  reauthenticateWithPopup,
  reauthenticateWithCredential,
  EmailAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
} from 'firebase/auth'
import { auth } from '../lib/firebase'
import { Card, Pill, SectionTitle, cx } from '../components/ui/primitives'
import { Sheet } from '../components/ui/Sheet'
import { CategoryIcon, isIconKey, ALL_ICON_KEYS } from '../components/ui/CategoryIcon'
import { toast } from '../components/ui/Toast'
import type { AccentId, Category, ID, IncomeSource, TransactionType } from '../types'
import { CURRENCIES } from '../types'
import { monthKey } from '../utils/date'
import { formatMoney } from '../utils/money'

// ---------------------------------------------------------------------------
// Settings — profile, income sources, budgets, categories, preferences and
// data controls. Tabs are deep-linkable via ?tab=...
// ---------------------------------------------------------------------------

type Tab = 'profile' | 'income' | 'budgets' | 'categories' | 'preferences' | 'data'

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'profile', label: 'Profile', icon: <ShieldCheck size={14} /> },
  { id: 'income', label: 'Income', icon: <CreditCard size={14} /> },
  { id: 'budgets', label: 'Budgets', icon: <Wallet size={14} /> },
  { id: 'categories', label: 'Categories', icon: <Tag size={14} /> },
  { id: 'preferences', label: 'Looks & habits', icon: <Palette size={14} /> },
  { id: 'data', label: 'Data', icon: <Database size={14} /> },
]

export function Settings() {
  const [params, setParams] = useSearchParams()
  const requested = params.get('tab') as Tab | null
  const valid = requested && TABS.some((t) => t.id === requested) ? requested : 'profile'
  const [tab, setTab] = useState<Tab>(valid)

  const setTabSafe = (t: Tab) => {
    setTab(t)
    setParams(t === 'profile' ? {} : { tab: t }, { replace: true })
  }

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">Settings</h1>
        <p className="mt-0.5 text-sm text-slate-500">Your money, your way.</p>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-white/[0.06] p-1 [-webkit-overflow-scrolling:touch] glass">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTabSafe(t.id)}
            className={cx(
              'flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all',
              tab === t.id ? 'bg-accent/15 text-accent' : 'text-slate-500 hover:text-slate-300',
            )}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && <ProfileTab />}
      {tab === 'income' && <IncomeTab />}
      {tab === 'budgets' && <BudgetsTab />}
      {tab === 'categories' && <CategoriesTab />}
      {tab === 'preferences' && <PreferencesTab />}
      {tab === 'data' && <DataTab />}
    </div>
  )
}

// ----------------------------- Profile -------------------------------------
function ProfileTab() {
  const profile = useStore((s) => s.profile)
  const updateProfile = useStore((s) => s.updateProfile)
  const deleteAccountData = useStore((s) => s.deleteAccountData)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [showReAuth, setShowReAuth] = useState(false)
  const [reAuthPassword, setReAuthPassword] = useState('')
  const [reAuthError, setReAuthError] = useState('')
  const [deleteLoading, setDeleteLoading] = useState(false)

  /** Perform the actual deletion after re-authentication. */
  const performDelete = async () => {
    const user = auth.currentUser
    if (!user) return
    try {
      // 1. Delete Firestore data first (safe — if this fails, nothing is lost)
      await deleteAccountData(user.uid)
      // 2. Delete Firebase Auth account
      await deleteUser(auth.currentUser!)
      // 3. Sign out and clear state
      await signOut(auth)
      localStorage.removeItem('fiscora.v1')
      window.location.reload()
    } catch (e) {
      console.error('[Fiscora] performDelete failed:', e)
      toast('Failed to delete account — try again', 'warning')
      setConfirmDelete(false)
      setShowReAuth(false)
      setDeleteLoading(false)
    }
  }

  const handleDeleteAccount = async () => {
    const user = auth.currentUser
    if (!user || deleteLoading) return
    setDeleteLoading(true)

    const providerId = user.providerData[0]?.providerId

    try {
      // Always re-authenticate first — this avoids the
      // auth/requires-recent-login error entirely.
      if (providerId === 'google.com') {
        await reauthenticateWithPopup(user, new GoogleAuthProvider())
        await performDelete()
      } else if (providerId === 'apple.com') {
        await reauthenticateWithPopup(user, new OAuthProvider('apple.com'))
        await performDelete()
      } else {
        // Email/password — show password dialog, don't delete yet
        setDeleteLoading(false)
        setShowReAuth(true)
      }
    } catch (e) {
      console.error('[Fiscora] handleDeleteAccount error:', e)
      toast('Re-authentication cancelled or failed', 'warning')
      setConfirmDelete(false)
      setDeleteLoading(false)
    }
  }

  const confirmReAuthAndDelete = async () => {
    const user = auth.currentUser
    if (!user || !user.email || deleteLoading) return
    setDeleteLoading(true)
    setReAuthError('')
    try {
      const cred = EmailAuthProvider.credential(user.email, reAuthPassword)
      await reauthenticateWithCredential(user, cred)
      await performDelete()
    } catch (e) {
      console.error('[Fiscora] confirmReAuthAndDelete error:', e)
      setReAuthError('Wrong password — try again')
      setDeleteLoading(false)
    }
  }

  if (!profile) return null
  return (
    <Card className="flex flex-col gap-4 p-5 animate-fade-in">
      <SectionTitle>About you</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="label">Name</span>
          <input value={profile.name} onChange={(e) => updateProfile({ name: e.target.value })} className="input" />
        </label>
        <label className="block">
          <span className="label">Campus / college</span>
          <input value={profile.campus ?? ''} onChange={(e) => updateProfile({ campus: e.target.value || null })} className="input" placeholder="e.g. IIIT Delhi" />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="label">Monthly income</span>
          <input type="number" value={profile.monthlyIncome || ''} onChange={(e) => updateProfile({ monthlyIncome: parseFloat(e.target.value) || 0 })} className="input tnum" placeholder="8000" />
        </label>
        <label className="block">
          <span className="label">Savings goal / month</span>
          <input type="number" value={profile.savingsGoalMonthly || ''} onChange={(e) => updateProfile({ savingsGoalMonthly: parseFloat(e.target.value) || 0 })} className="input tnum" placeholder="1500" />
        </label>
      </div>
      <label className="block">
        <span className="label">Expected fixed expenses</span>
        <input type="number" value={profile.expectedFixedExpenses || ''} onChange={(e) => updateProfile({ expectedFixedExpenses: parseFloat(e.target.value) || 0 })} className="input tnum" placeholder="2000" />
      </label>
      <p className="text-2xs text-slate-600">Changes apply instantly to your budgets and dashboard.</p>

      <div className="border-t border-white/[0.06] pt-4 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => signOut(auth)}
          className="btn-ghost w-full py-2.5 text-sm text-slate-400"
        >
          <LogOut size={16} /> Sign out
        </button>
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="btn-ghost w-full py-2.5 text-sm text-rose-400 hover:text-rose-300"
        >
          <Trash2 size={16} /> Delete account
        </button>
      </div>

      {/* Delete account confirmation */}
      <Sheet open={confirmDelete} onClose={() => { if (!deleteLoading) { setConfirmDelete(false); setShowReAuth(false) } }} title="Delete account?" size="sm" footer={
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => { setConfirmDelete(false); setShowReAuth(false); setDeleteLoading(false) }} disabled={deleteLoading} className="btn-ghost">Cancel</button>
          <button type="button" onClick={handleDeleteAccount} disabled={deleteLoading} className="btn-danger disabled:opacity-40">
            {deleteLoading ? 'Deleting...' : <><Trash2 size={16} /> Delete everything</>}
          </button>
        </div>
      }>
        <p className="text-sm leading-relaxed text-slate-400">
          This permanently deletes your account, all transactions, budgets, goals and preferences from our servers. This cannot be undone.
        </p>
      </Sheet>

      {/* Re-authentication password prompt (email/password users only) */}
      <Sheet open={showReAuth} onClose={() => { if (!deleteLoading) { setShowReAuth(false); setReAuthPassword(''); setReAuthError('') } }} title="Confirm it's you" size="sm" footer={
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => { setShowReAuth(false); setReAuthPassword(''); setReAuthError(''); setDeleteLoading(false) }} disabled={deleteLoading} className="btn-ghost">Cancel</button>
          <button
            type="button"
            onClick={confirmReAuthAndDelete}
            disabled={!reAuthPassword || deleteLoading}
            className="btn-danger disabled:opacity-40"
          >
            {deleteLoading ? 'Deleting...' : <><ShieldCheck size={16} /> Confirm</>}
          </button>
        </div>
      }>
        <p className="text-sm leading-relaxed text-slate-400">
          For your security, Firebase requires you to re-enter your password before deleting your account.
        </p>
        <label className="mt-3 block">
          <span className="label">Password</span>
          <input
            type="password"
            value={reAuthPassword}
            onChange={(e) => { setReAuthPassword(e.target.value); setReAuthError('') }}
            className="input"
            placeholder="Enter your password"
            autoFocus
          />
        </label>
        {reAuthError && <p className="mt-2 text-xs text-rose-400">{reAuthError}</p>}
      </Sheet>
    </Card>
  )
}

// ----------------------------- Income --------------------------------------
function IncomeTab() {
  const sources = useStore((s) => s.incomeSources)
  const preferences = useStore((s) => s.preferences)
  const addIncomeSource = useStore((s) => s.addIncomeSource)
  const updateIncomeSource = useStore((s) => s.updateIncomeSource)
  const deleteIncomeSource = useStore((s) => s.deleteIncomeSource)
  const [editing, setEditing] = useState<IncomeSource | 'new' | null>(null)

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      <Card className="p-5">
        <SectionTitle action={
          <button type="button" onClick={() => setEditing('new')} className="btn-ghost px-3 py-1.5 text-xs"><Plus size={14} /> Add source</button>
        }>
          Income sources
        </SectionTitle>
        <p className="mt-1 text-xs text-slate-500">Monthly, weekly, one-time or recurring — all count toward your available money.</p>
        <div className="mt-4 flex flex-col gap-2">
          {sources.length === 0 && <p className="text-sm text-slate-500">No income sources yet.</p>}
          {sources.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 rounded-lg bg-white/[0.03] px-4 py-3.5">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-slate-200">{s.name}</div>
                <div className="flex items-center gap-2 text-2xs text-slate-500">
                  <span className="capitalize">{s.frequency}</span>
                  {!s.active && <span className="chip border-rose-500/20 bg-rose-500/10 text-rose-300">paused</span>}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-display font-semibold text-emerald-400 tnum">+{formatMoney(s.amount, preferences.currency)}</span>
                <button type="button" onClick={() => setEditing(s)} aria-label="Edit" className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-white/[0.06] hover:text-slate-200">
                  <Pencil size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <IncomeSheet
        source={editing === 'new' ? null : editing}
        open={editing !== null}
        onClose={() => setEditing(null)}
        onSave={(data, id) => {
          if (id) {
            updateIncomeSource(id, data)
            toast('Income updated')
          } else {
            addIncomeSource(data)
            toast('Income source added')
          }
          setEditing(null)
        }}
        onDelete={(id) => {
          deleteIncomeSource(id)
          toast('Removed', 'info')
          setEditing(null)
        }}
      />
    </div>
  )
}

function IncomeSheet({
  source,
  open,
  onClose,
  onSave,
  onDelete,
}: {
  source: IncomeSource | null
  open: boolean
  onClose: () => void
  onSave: (data: Omit<IncomeSource, 'id' | 'createdAt'>, id?: string) => void
  onDelete: (id: string) => void
}) {
  const key = source?.id ?? 'new'
  const [name, setName] = useState(source?.name ?? '')
  const [amount, setAmount] = useState(source ? String(source.amount) : '')
  const [frequency, setFrequency] = useState<IncomeSource['frequency']>(source?.frequency ?? 'monthly')
  const [active, setActive] = useState(source?.active ?? true)
  const [note, setNote] = useState(source?.note ?? '')

  useEffect(() => {
    setName(source?.name ?? '')
    setAmount(source ? String(source.amount) : '')
    setFrequency(source?.frequency ?? 'monthly')
    setActive(source?.active ?? true)
    setNote(source?.note ?? '')
  }, [key])

  const submit = () => {
    if (!name.trim() || !(parseFloat(amount) > 0)) return
    onSave(
      {
        name: name.trim(),
        amount: parseFloat(amount),
        frequency,
        receivedOn: source?.receivedOn ?? new Date().toISOString().slice(0, 10),
        active,
        note: note.trim() || undefined,
      },
      source?.id,
    )
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={source ? 'Edit income' : 'Add income source'}
      footer={
        <div className="flex items-center gap-3">
          {source && (
            <button type="button" onClick={() => onDelete(source.id)} className="btn-danger shrink-0 px-3 py-3">
              <Trash2 size={16} />
            </button>
          )}
          <button type="button" onClick={submit} disabled={!name.trim() || !(parseFloat(amount) > 0)} className="btn-primary flex-1 py-3.5 text-base">
            Save
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <label className="block">
          <span className="label">Source name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pocket money, Internship stipend" className="input" autoFocus />
        </label>
        <label className="block">
          <span className="label">Amount</span>
          <input type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="8000" className="input tnum text-lg" />
        </label>
        <div>
          <span className="label">How often?</span>
          <div className="flex flex-wrap gap-2">
            {(['monthly', 'weekly', 'one-time', 'recurring'] as const).map((f) => (
              <Pill key={f} active={frequency === f} onClick={() => setFrequency(f)}>
                {f === 'one-time' ? 'One time' : f}
              </Pill>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="label">Note</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. from parents on the 1st" className="input" />
        </label>
        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-white/[0.03] px-3.5 py-3">
          <span className="text-sm text-slate-300">Source active</span>
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" />
        </label>
      </div>
    </Sheet>
  )
}

// ----------------------------- Budgets -------------------------------------
function BudgetsTab() {
  const budgets = useStore((s) => s.budgets)
  const categories = useStore((s) => s.categories)
  const preferences = useStore((s) => s.preferences)
  const setBudget = useStore((s) => s.setBudget)

  const month = monthKey(new Date())
  const cur = preferences.currency
  const monthBudgets = useMemo(() => budgets.filter((b) => b.month === month), [budgets, month])
  const overall = monthBudgets.find((b) => b.categoryId === null)
  const catBudgets = monthBudgets.filter((b) => b.categoryId !== null)
  const spentByCat = useStore((s) => s.transactions)
  const spentMap = useMemo(() => {
    const m = new Map<string, number>()
    for (const t of spentByCat) {
      if (t.type === 'expense' && t.date.slice(0, 7) === month) m.set(t.categoryId, (m.get(t.categoryId) ?? 0) + t.amount)
    }
    return m
  }, [spentByCat, month])

  const [editTarget, setEditTarget] = useState<'overall' | string | null>(null)
  const editingBudget = editTarget === 'overall' ? overall : catBudgets.find((b) => b.categoryId === editTarget)

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      <Card className="p-5">
        <SectionTitle action={
          <button type="button" onClick={() => setEditTarget('overall')} className="btn-ghost px-3 py-1.5 text-xs"><Pencil size={13} /> Edit</button>
        }>
          Monthly budget
        </SectionTitle>
        <div className="mt-3 flex items-baseline justify-between">
          <span className="font-display text-3xl font-bold text-slate-100 tnum">{formatMoney(overall?.amount ?? 0, cur)}</span>
          <span className="text-xs text-slate-500">resets every month</span>
        </div>
        <p className="mt-1 text-xs text-slate-500">Safe-to-spend and burnout warnings are calculated from this.</p>
      </Card>

      <Card className="p-5">
        <SectionTitle>Per-category caps</SectionTitle>
        <p className="mt-1 text-xs text-slate-500">Optional — give a category a soft ceiling and Fiscora will warn when you near it.</p>
        <div className="mt-4 flex flex-col gap-2">
          {categories.filter((c) => c.type === 'expense').map((c) => {
            const b = catBudgets.find((x) => x.categoryId === c.id)
            if (!b) return null
            const spent = spentMap.get(c.id) ?? 0
            return (
              <div key={c.id} className="flex items-center gap-3 rounded-lg bg-white/[0.03] px-4 py-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${c.color}1f`, color: c.color }}>
                  <CategoryIcon icon={c.icon} size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-200">{c.name}</div>
                  <div className="text-2xs text-slate-500 tnum">
                    {formatMoney(spent, cur)} of {formatMoney(b.amount, cur)} spent
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <span className="font-display text-sm font-semibold text-slate-300 tnum">{formatMoney(b.amount, cur)}</span>
                  <button type="button" onClick={() => setEditTarget(c.id)} aria-label={`Edit ${c.name} budget`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-white/[0.06] hover:text-slate-200">
                    <Pencil size={13} />
                  </button>
                </div>
              </div>
            )
          })}
          {catBudgets.length === 0 && (
            <p className="py-2 text-sm text-slate-500">No category caps yet. Add one to keep a close eye on, say, snacks or shopping.</p>
          )}
          <button type="button" onClick={() => setEditTarget('new')} className="btn-ghost w-full py-2.5 text-xs">
            <Plus size={14} /> Add category cap
          </button>
        </div>
      </Card>

      <BudgetSheet
        open={editTarget !== null}
        onClose={() => setEditTarget(null)}
        current={editingBudget}
        categories={categories.filter((c) => c.type === 'expense')}
        onSave={(categoryId, amount) => {
          setBudget(month, categoryId, amount)
          toast(categoryId === null ? 'Monthly budget updated' : 'Category cap updated')
          setEditTarget(null)
        }}
      />
    </div>
  )
}

function BudgetSheet({
  open,
  onClose,
  current,
  categories,
  onSave,
}: {
  open: boolean
  onClose: () => void
  current: { categoryId: ID | null; amount: number } | undefined
  categories: Category[]
  onSave: (categoryId: ID | null, amount: number) => void
}) {
  const key = current?.categoryId ?? 'new'
  const [categoryId, setCategoryId] = useState<ID | null>(null)
  const [amount, setAmount] = useState('')

  useEffect(() => {
    setCategoryId(current?.categoryId ?? (categories.length ? categories[0].id : null))
    setAmount(current ? String(current.amount) : '')
  }, [key])

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Set a budget"
      footer={
        <button
          type="button"
          onClick={() => onSave(categoryId, parseFloat(amount))}
          disabled={!(parseFloat(amount) > 0) || categoryId === null}
          className="btn-primary w-full py-3.5 text-base"
        >
          Save budget
        </button>
      }
    >
      <div className="flex flex-col gap-4">
        <div>
          <span className="label">Scope</span>
          <div className="flex flex-wrap gap-2">
            <Pill active={categoryId === null} onClick={() => setCategoryId(null)}>Overall month</Pill>
            {categories.map((c) => (
              <Pill key={c.id} active={categoryId === c.id} onClick={() => setCategoryId(c.id)}>
                {c.name}
              </Pill>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="label">Monthly amount</span>
          <input type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="8000" className="input tnum text-lg" autoFocus />
        </label>
      </div>
    </Sheet>
  )
}

// ----------------------------- Categories ----------------------------------
function CategoriesTab() {
  const categories = useStore((s) => s.categories)
  const transactions = useStore((s) => s.transactions)
  const addCategory = useStore((s) => s.addCategory)
  const updateCategory = useStore((s) => s.updateCategory)
  const deleteCategory = useStore((s) => s.deleteCategory)
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  const [typeFilter, setTypeFilter] = useState<TransactionType>('expense')

  const list = categories.filter((c) => c.type === typeFilter)
  const usageCount = (id: string) => transactions.filter((t) => t.categoryId === id).length

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      <Card className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <SectionTitle>Categories</SectionTitle>
            <p className="mt-1 text-xs text-slate-500">{list.length} {typeFilter} categories · custom ones are yours to style</p>
          </div>
          <button type="button" onClick={() => setEditing('new')} className="btn-primary px-3.5 py-2 text-xs">
            <Plus size={14} /> New
          </button>
        </div>
        <div className="mt-4 flex gap-2">
          <Pill active={typeFilter === 'expense'} onClick={() => setTypeFilter('expense')}>Expense</Pill>
          <Pill active={typeFilter === 'income'} onClick={() => setTypeFilter('income')}>Income</Pill>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {list.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setEditing(c)}
              className="flex items-center gap-3 rounded-lg border border-white/[0.05] bg-white/[0.02] px-4 py-3.5 text-left transition-colors hover:bg-white/[0.05]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `${c.color}1f`, color: c.color }}>
                <CategoryIcon icon={c.icon} size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
                  {c.name}
                  {!c.builtIn && <span className="chip border-white/[0.08] bg-white/[0.04] text-slate-500">custom</span>}
                </div>
                <div className="text-2xs text-slate-500 tnum">{usageCount(c.id)} used · {c.subcategories.length} subcategories</div>
              </div>
              <Pencil size={14} className="shrink-0 text-slate-600" />
            </button>
          ))}
        </div>
      </Card>

      <CategorySheet
        category={editing === 'new' ? null : editing}
        open={editing !== null}
        onClose={() => setEditing(null)}
        usedCount={editing && editing !== 'new' ? usageCount(editing.id) : 0}
        onSave={(data, id) => {
          if (id) {
            updateCategory(id, data)
            toast('Category updated')
          } else {
            addCategory(data)
            toast('Category created')
          }
          setEditing(null)
        }}
        onDelete={(id) => {
          deleteCategory(id)
          toast('Category removed', 'info')
          setEditing(null)
        }}
      />
    </div>
  )
}

function CategorySheet({
  category,
  open,
  onClose,
  usedCount,
  onSave,
  onDelete,
}: {
  category: Category | null
  open: boolean
  onClose: () => void
  usedCount: number
  onSave: (data: Omit<Category, 'id'>, id?: string) => void
  onDelete: (id: string) => void
}) {
  const key = category?.id ?? 'new'
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('shapes')
  const [color, setColor] = useState('#10B981')
  const [type, setType] = useState<TransactionType>('expense')
  const [subs, setSubs] = useState('')

  useEffect(() => {
    setName(category?.name ?? '')
    setIcon(category?.icon ?? 'shapes')
    setColor(category?.color ?? '#10B981')
    setType(category?.type ?? 'expense')
    setSubs(category?.subcategories.join(', ') ?? '')
  }, [key])

  const COLORS = ['#10B981', '#22D3EE', '#38BDF8', '#8B5CF6', '#F43F5E', '#F97316', '#F59E0B', '#EAB308', '#EC4899', '#84CC16', '#06B6D4', '#A78BFA', '#FACC15', '#34D399', '#FB7185', '#CBD5E1']

  const submit = () => {
    if (!name.trim()) return
    onSave(
      {
        name: name.trim(),
        icon,
        color,
        type,
        builtIn: false,
        subcategories: subs.split(',').map((s) => s.trim()).filter(Boolean),
      },
      category?.id,
    )
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={category ? `Edit · ${category.name}` : 'New category'}
      footer={
        <div className="flex items-center gap-3">
          {category && !category.builtIn && (
            <button type="button" onClick={() => onDelete(category.id)} className="btn-danger shrink-0 px-3 py-3">
              <Trash2 size={16} />
            </button>
          )}
          <button type="button" onClick={submit} disabled={!name.trim()} className="btn-primary flex-1 py-3">
            Save category
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {category?.builtIn && (
          <p className="rounded-xl bg-white/[0.03] px-3.5 py-2.5 text-2xs leading-relaxed text-slate-500">
            Built-in category — used by {usedCount} transactions. You can restyle it, but it can’t be deleted.
          </p>
        )}
        <label className="block">
          <span className="label">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Chai & filter coffee" className="input" autoFocus />
        </label>
        {!category && (
          <div>
            <span className="label">Kind</span>
            <div className="flex gap-2">
              <Pill active={type === 'expense'} onClick={() => setType('expense')}>Expense</Pill>
              <Pill active={type === 'income'} onClick={() => setType('income')}>Income</Pill>
            </div>
          </div>
        )}
        <div>
          <span className="label">Icon</span>
          <div className="flex flex-wrap gap-1.5">
            {ALL_ICON_KEYS.filter((k) => isIconKey(k)).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setIcon(k)}
                className={cx(
                  'flex h-9 w-9 items-center justify-center rounded-lg border transition-all',
                  icon === k ? 'border-accent/50 bg-accent/12 text-accent' : 'border-white/[0.06] text-slate-500 hover:text-slate-300',
                )}
              >
                <CategoryIcon icon={k} size={16} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="label">Colour</span>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)} aria-label={`Colour ${c}`} className={cx('h-7 w-7 rounded-full transition-transform', color === c && 'scale-110 ring-2 ring-white/60 ring-offset-2 ring-offset-ink-800')} style={{ background: c }} />
            ))}
          </div>
        </div>
        <label className="block">
          <span className="label">Subcategories (comma separated)</span>
          <input value={subs} onChange={(e) => setSubs(e.target.value)} placeholder="e.g. Latte, Cold coffee, Chai" className="input" />
        </label>
      </div>
    </Sheet>
  )
}

// ----------------------------- Preferences ---------------------------------
function PreferencesTab() {
  const preferences = useStore((s) => s.preferences)
  const updatePreferences = useStore((s) => s.updatePreferences)
  const convertCurrency = useStore((s) => s.convertCurrency)
  const [convertingTo, setConvertingTo] = useState<string | null>(null)

  const handleCurrencyChange = async (newCurrency: string) => {
    if (newCurrency === preferences.currency || convertingTo) return
    setConvertingTo(newCurrency)
    try {
      await convertCurrency(preferences.currency, newCurrency)
      toast(`Converted all amounts to ${newCurrency}`)
    } catch (e) {
      console.error('[Fiscora] Currency conversion failed:', e)
      toast('Could not fetch exchange rate — check your connection', 'warning')
    } finally {
      setConvertingTo(null)
    }
  }

  const ACCENTS: { id: AccentId; name: string; color: string }[] = [
    { id: 'emerald', name: 'Emerald', color: '#10B981' },
    { id: 'mint', name: 'Mint', color: '#2DD4BF' },
    { id: 'sky', name: 'Sky', color: '#38BDF8' },
    { id: 'violet', name: 'Violet', color: '#8B5CF6' },
    { id: 'rose', name: 'Rose', color: '#F472B6' },
    { id: 'amber', name: 'Amber', color: '#F5B944' },
  ]

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      <Card className="p-5">
        <SectionTitle><span className="flex items-center gap-2"><Palette size={14} className="text-accent" /> Look &amp; feel</span></SectionTitle>
        <div className="mt-4">
          <span className="label">Accent colour</span>
          <div className="flex flex-wrap gap-3">
            {ACCENTS.map((a) => (
              <button key={a.id} type="button" onClick={() => updatePreferences({ accentId: a.id })} className="group flex flex-col items-center gap-1.5">
                <span
                  className={cx(
                    'flex h-9 w-9 items-center justify-center rounded-full transition-all',
                    preferences.accentId === a.id && 'ring-2 ring-white/70 ring-offset-2 ring-offset-ink-800',
                  )}
                  style={{ background: a.color }}
                >
                  {preferences.accentId === a.id && <span className="text-xs font-bold text-ink-950">✓</span>}
                </span>
                <span className={cx('text-2xs', preferences.accentId === a.id ? 'text-slate-200' : 'text-slate-500')}>{a.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="mt-5">
          <div className="flex items-center justify-between">
            <span className="label">Currency</span>
            {convertingTo && (
              <span className="flex items-center gap-1.5 text-2xs text-slate-500">
                <RefreshCw size={11} className="animate-spin" /> Fetching live rate…
              </span>
            )}
          </div>
          <p className="mb-3 text-2xs text-slate-600">
            Changing currency converts all your amounts using today's live exchange rate.
          </p>
          <div className="flex flex-wrap gap-2">
            {CURRENCIES.map((c) => {
              const isLoading = convertingTo === c
              const isActive = preferences.currency === c
              return (
                <button
                  key={c}
                  type="button"
                  disabled={!!convertingTo}
                  onClick={() => handleCurrencyChange(c)}
                  className={cx(
                    'chip border transition-all',
                    isActive
                      ? 'border-accent/40 bg-accent/15 text-accent'
                      : 'border-white/[0.08] bg-white/[0.04] text-slate-300 hover:border-white/[0.15]',
                    convertingTo && !isLoading && 'opacity-40 cursor-not-allowed',
                  )}
                >
                  {isLoading ? <RefreshCw size={11} className="animate-spin" /> : null}
                  {c}
                </button>
              )
            })}
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <SectionTitle><span className="flex items-center gap-2"><Sparkles size={14} className="text-accent" /> Habits &amp; coaching</span></SectionTitle>
        <div className="mt-3 flex flex-col gap-3">
          <Toggle
            label="Money coach tips"
            hint="Warm, practical nudges about your spending."
            checked={preferences.coachingEnabled}
            onChange={(v) => updatePreferences({ coachingEnabled: v })}
          />
          <Toggle
            label="Campus mode"
            hint="Prioritises canteen, travel, hostel and exam spending."
            checked={preferences.campusMode}
            onChange={(v) => updatePreferences({ campusMode: v })}
          />
          <Toggle
            label="Before-you-buy check"
            hint="A gentle 4-question pause on larger want-purchases."
            checked={preferences.beforeYouBuyEnabled}
            onChange={(v) => updatePreferences({ beforeYouBuyEnabled: v })}
          />
          <Toggle
            label="Evening reminder"
            hint="A nudge to log the day's spends."
            checked={preferences.dailyReminderTime !== null}
            onChange={(v) => updatePreferences({ dailyReminderTime: v ? '21:00' : null })}
          />
          <Toggle
            label="Notifications"
            hint="Budget warnings and streak alerts."
            checked={preferences.notificationsEnabled}
            onChange={(v) => updatePreferences({ notificationsEnabled: v })}
          />
        </div>
      </Card>

      <Card className="flex items-center gap-3 p-4">
        <Bell size={16} className="shrink-0 text-slate-500" />
        <p className="text-xs leading-relaxed text-slate-500">
          The weekly progress nudge appears in-app each time you open Fiscora, and we ask for notification permission so future nudges can arrive even when the app is closed. True server push is the next step.
        </p>
      </Card>
    </div>
  )
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-white/[0.03] px-3.5 py-3">
      <div className="min-w-0">
        <div className="text-sm font-medium text-slate-200">{label}</div>
        <div className="text-2xs text-slate-500">{hint}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200',
          checked ? 'bg-accent' : 'bg-white/[0.12]',
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200',
            checked ? 'left-[22px]' : 'left-0.5',
          )}
        />
      </button>
    </div>
  )
}

// ----------------------------- Data ----------------------------------------
function DataTab() {
  const transactions = useStore((s) => s.transactions)
  const categories = useStore((s) => s.categories)
  const goals = useStore((s) => s.goals)
  const preferences = useStore((s) => s.preferences)
  const resetApp = useStore((s) => s.resetApp)
  const clearAllData = useStore((s) => s.clearAllData)
  const [confirm, setConfirm] = useState<'sample' | 'clear' | null>(null)

  const [updating, setUpdating] = useState(false)

  const handleForceUpdate = async () => {
    setUpdating(true)
    toast('Refreshing app and fetching latest version...', 'info')
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations()
        for (const reg of registrations) {
          await reg.update()
          await reg.unregister()
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys()
        await Promise.all(keys.map((k) => caches.delete(k)))
      }
    } catch {
      // continue
    }
    window.location.href = window.location.origin + '/?t=' + Date.now()
  }

  const exportAll = () => {
    const data = JSON.stringify(
      { exportedAt: new Date().toISOString(), transactions, categories, goals, preferences },
      null,
      2,
    )
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fiscora-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast('Backup downloaded')
  }

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      <Card className="p-5">
        <SectionTitle>
          <span className="flex items-center gap-2">
            <RefreshCw size={14} className={cx('text-accent', updating && 'animate-spin')} /> App Updates
          </span>
        </SectionTitle>
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3.5 py-3">
          <div>
            <div className="text-sm font-medium text-slate-200">Fetch latest version</div>
            <div className="text-2xs text-slate-500">Clears offline cache & reloads fresh update.</div>
          </div>
          <button
            type="button"
            onClick={handleForceUpdate}
            disabled={updating}
            className="btn-primary shrink-0 px-3.5 py-2 text-xs"
          >
            <RefreshCw size={13} className={updating ? 'animate-spin' : ''} /> {updating ? 'Updating...' : 'Update now'}
          </button>
        </div>
      </Card>

      <Card className="p-5">
        <SectionTitle><span className="flex items-center gap-2"><Download size={14} className="text-accent" /> Export</span></SectionTitle>
        <p className="mt-1 text-xs text-slate-500">Your data lives in this browser. Take it with you anytime.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={exportAll} className="btn-ghost py-2.5 text-xs"><Download size={14} /> Full backup (JSON)</button>
        </div>
      </Card>

      <Card className="p-5">
        <SectionTitle>Reset</SectionTitle>
        <div className="mt-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3.5 py-3">
            <div>
              <div className="text-sm font-medium text-slate-200">Reload sample data</div>
              <div className="text-2xs text-slate-500">Replaces everything with the demo student story.</div>
            </div>
            <button type="button" onClick={() => setConfirm('sample')} className="btn-ghost shrink-0 px-3 py-2 text-xs">Load sample</button>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/15 bg-rose-500/[0.04] px-3.5 py-3">
            <div>
              <div className="text-sm font-medium text-rose-300">Delete everything</div>
              <div className="text-2xs text-slate-500">Wipes all transactions, income, goals and settings.</div>
            </div>
            <button type="button" onClick={() => setConfirm('clear')} className="btn-danger shrink-0 px-3 py-2 text-xs"><Trash2 size={13} /> Clear</button>
          </div>
        </div>
      </Card>

      <Card className="flex items-start gap-3 p-4">
        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-accent" />
        <p className="text-xs leading-relaxed text-slate-500">
          Everything stays on your device — nothing is uploaded anywhere. Fiscora is a private treasury, not a data farm.
        </p>
      </Card>

      <Sheet open={confirm !== null} onClose={() => setConfirm(null)} title={confirm === 'sample' ? 'Load sample data?' : 'Delete everything?'} size="sm" footer={
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setConfirm(null)} className="btn-ghost">Cancel</button>
          <button
            type="button"
            onClick={() => {
              if (confirm === 'sample') {
                resetApp(true)
                toast('Sample data loaded')
              } else {
                clearAllData()
                // Sync cleared data to Firestore
                const user = auth.currentUser
                if (user) {
                  const saveToFirestore = useStore.getState().saveToFirestore
                  saveToFirestore(user.uid)
                }
                toast('All data cleared', 'info')
              }
              setConfirm(null)
            }}
            className={confirm === 'sample' ? 'btn-primary' : 'btn-danger'}
          >
            <X size={16} /> {confirm === 'sample' ? 'Load sample' : 'Delete all'}
          </button>
        </div>
      }>
        <p className="text-sm leading-relaxed text-slate-400">
          {confirm === 'sample'
            ? 'This replaces your current data with the demo story (Aarav’s month). A backup first is always smart.'
            : 'This permanently removes every transaction, income source, goal and preference. Consider a backup export first.'}
        </p>
      </Sheet>
    </div>
  )
}
