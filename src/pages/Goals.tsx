import { useMemo, useState } from 'react'
import { Plus, Rocket, Target, Trash2, X } from 'lucide-react'
import { useStore } from '../store/useStore'
import { Card, Pill, ProgressBar, SectionTitle, cx } from '../components/ui/primitives'
import { Sheet } from '../components/ui/Sheet'
import { CategoryIcon } from '../components/ui/CategoryIcon'
import { EmptyState } from '../components/ui/EmptyState'
import { MobileTwinTabs } from '../components/ui/MobileTwinTabs'
import { toast } from '../components/ui/Toast'
import { GOAL_ICON_KEYS } from '../data/categories'
import { formatMoney } from '../utils/money'
import { todayISO } from '../utils/date'

// ---------------------------------------------------------------------------
// Goals — savings buckets (gadgets, courses, emergency fund, trips…). Add,
// top up, and watch progress toward the target with expected-completion pace.
// ---------------------------------------------------------------------------

const GOAL_COLORS = ['#10B981', '#22D3EE', '#F59E0B', '#8B5CF6', '#F43F5E', '#3B82F6', '#A3E635', '#F97316']

export function Goals() {
  const goals = useStore((s) => s.goals)
  const preferences = useStore((s) => s.preferences)
  const addGoal = useStore((s) => s.addGoal)
  const deleteGoal = useStore((s) => s.deleteGoal)
  const addGoalContribution = useStore((s) => s.addGoalContribution)

  const [showCreate, setShowCreate] = useState(false)
  const [topUpGoal, setTopUpGoal] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const cur = preferences.currency
  const totalSaved = useMemo(() => goals.reduce((s, g) => s + g.contributions.reduce((x, c) => x + c.amount, 0), 0), [goals])
  const totalTarget = useMemo(() => goals.reduce((s, g) => s + g.target, 0), [goals])

  if (goals.length === 0) {
    return (
      <div className="animate-fade-up">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">Goal buckets</h1>
            <p className="mt-0.5 text-sm text-slate-500">Give every rupee a mission.</p>
          </div>
        </div>
        <div className="mt-4">
          <MobileTwinTabs
            tabs={[
              { label: 'Savings & Vaults', to: '/savings', active: false },
              { label: 'Goal Buckets', to: '/goals', active: true },
            ]}
          />
        </div>
        <Card className="mt-5">
          <EmptyState
            icon={<Rocket size={22} />}
            title="Save for something real"
            message="A gadget, a course, an emergency cushion, that trip with friends. Create a bucket and add to it whenever you can."
            action={
              <button type="button" onClick={() => setShowCreate(true)} className="btn-primary">
                <Plus size={16} /> Create a goal
              </button>
            }
          />
        </Card>
        <GoalCreateSheet
          open={showCreate}
          onClose={() => setShowCreate(false)}
          onCreate={(g) => {
            addGoal(g)
            toast('Goal bucket created')
          }}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">Goal buckets</h1>
          <p className="mt-0.5 text-sm text-slate-500">Save a little, often.</p>
        </div>
        <button type="button" onClick={() => setShowCreate(true)} className="btn-primary px-3.5 py-2 text-xs sm:px-4 sm:py-2.5 sm:text-sm shrink-0">
          <Plus size={16} /> <span>New goal</span>
        </button>
      </div>

      <MobileTwinTabs
        tabs={[
          { label: 'Savings & Vaults', to: '/savings', active: false },
          { label: 'Goal Buckets', to: '/goals', active: true, count: goals.length },
        ]}
      />

      {/* overall progress */}
      {totalTarget > 0 && (
        <Card className="p-5">
          <SectionTitle><span className="flex items-center gap-2"><Target size={14} className="text-accent" /> All buckets</span></SectionTitle>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-display text-2xl font-bold text-slate-100 tnum">{formatMoney(totalSaved, cur)}</span>
            <span className="text-sm text-slate-500 tnum">of {formatMoney(totalTarget, cur)}</span>
          </div>
          <ProgressBar value={totalSaved} max={totalTarget} className="mt-3" height={10} />
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {goals.map((goal) => {
          const saved = goal.contributions.reduce((s, c) => s + c.amount, 0)
          const pct = Math.min(100, Math.round((saved / goal.target) * 100))
          const remaining = Math.max(0, goal.target - saved)
          return (
            <Card key={goal.id} className="relative h-full overflow-hidden p-5 card-hover">
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-15 blur-2xl" style={{ background: goal.color }} />
              <div className="relative">
                <div className="flex items-start justify-between gap-2 sm:gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                      style={{ background: `${goal.color}1f`, color: goal.color }}
                    >
                      <CategoryIcon icon={goal.icon} size={20} />
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-base font-semibold tracking-tight text-slate-100 truncate">{goal.name}</div>
                      <div className="text-2xs text-slate-500 tnum">
                        {goal.deadline ? `by ${new Date(goal.deadline + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : 'no deadline'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setTopUpGoal(goal.id)}
                      className="chip border border-accent/25 bg-accent/10 text-accent hover:bg-accent/20 transition-colors"
                    >
                      <Plus size={12} /> Top up
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${goal.name}`}
                      onClick={() => setConfirmDelete(goal.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between">
                  <span className={cx('font-display text-2xl font-bold tnum', pct >= 100 ? 'text-accent' : 'text-slate-100')}>
                    {formatMoney(saved, cur)}
                  </span>
                  <span className="text-sm text-slate-500 tnum">{pct}% of {formatMoney(goal.target, cur)}</span>
                </div>
                <ProgressBar value={saved} max={goal.target} color={goal.color} className="mt-2" height={8} />

                <div className="mt-3 flex items-center justify-between text-2xs text-slate-500">
                  <span>{remaining > 0 ? `${formatMoney(remaining, cur)} to go` : 'Goal reached 🎉'}</span>
                  {goal.contributions.length > 0 && <span>{goal.contributions.length} contribution{goal.contributions.length > 1 ? 's' : ''}</span>}
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <GoalCreateSheet
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreate={(g) => {
          addGoal(g)
          toast('Goal bucket created')
        }}
      />

      <TopUpSheet
        goal={goals.find((g) => g.id === topUpGoal)}
        onClose={() => setTopUpGoal(null)}
        onAdd={(amount) => {
          if (topUpGoal) {
            addGoalContribution(topUpGoal, amount)
            toast('Added to goal bucket')
          }
          setTopUpGoal(null)
        }}
      />

      <DeleteConfirm
        goal={goals.find((g) => g.id === confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) deleteGoal(confirmDelete)
          setConfirmDelete(null)
        }}
      />
    </div>
  )
}

function GoalCreateSheet({
  open,
  onClose,
  onCreate,
}: {
  open: boolean
  onClose: () => void
  onCreate: (g: { name: string; icon: string; color: string; target: number; deadline?: string }) => void
}) {
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [icon, setIcon] = useState('rocket')
  const [color, setColor] = useState(GOAL_COLORS[0])
  const [deadline, setDeadline] = useState('')

  const submit = () => {
    const t = parseFloat(target)
    if (!name.trim() || !(t > 0)) return
    onCreate({ name: name.trim(), icon, color, target: t, deadline: deadline || undefined })
    setName('')
    setTarget('')
    setDeadline('')
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="New goal bucket" footer={
      <button type="button" onClick={submit} disabled={!name.trim() || !(parseFloat(target) > 0)} className="btn-primary w-full py-3.5 text-base">
        Create bucket
      </button>
    }>
      <div className="flex flex-col gap-5">
        <div>
          <span className="label">What are you saving for?</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. New headphones, Course fee, Trip" className="input" autoFocus />
        </div>
        <div>
          <span className="label">Target amount</span>
          <input type="number" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="2500" className="input tnum" />
        </div>
        <div>
          <span className="label">Icon</span>
          <div className="flex flex-wrap gap-2">
            {GOAL_ICON_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setIcon(k)}
                className={cx(
                  'flex h-10 w-10 items-center justify-center rounded-xl border transition-all',
                  icon === k ? 'border-accent/50 bg-accent/12 text-accent' : 'border-white/[0.07] text-slate-500 hover:text-slate-300',
                )}
              >
                <CategoryIcon icon={k} size={18} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="label">Colour</span>
          <div className="flex flex-wrap gap-2">
            {GOAL_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={`Colour ${c}`}
                className={cx('h-8 w-8 rounded-full transition-transform', color === c && 'scale-110 ring-2 ring-white/60 ring-offset-2 ring-offset-ink-800')}
                style={{ background: c }}
              />
            ))}
          </div>
        </div>
        <div>
          <span className="label">Target date (optional)</span>
          <input type="date" value={deadline} min={todayISO()} onChange={(e) => setDeadline(e.target.value)} className="input" />
        </div>
      </div>
    </Sheet>
  )
}

function TopUpSheet({
  goal,
  onClose,
  onAdd,
}: {
  goal?: { name: string; target: number; contributions: { amount: number }[] }
  onClose: () => void
  onAdd: (amount: number) => void
}) {
  const preferences = useStore((s) => s.preferences)
  const [amount, setAmount] = useState('')
  const saved = goal?.contributions.reduce((s, c) => s + c.amount, 0) ?? 0
  const remaining = goal ? Math.max(0, goal.target - saved) : 0

  const quickAmounts = goal ? [100, 250, 500].filter((a) => a <= remaining || remaining === 0) : [100, 250, 500]

  return (
    <Sheet
      open={Boolean(goal)}
      onClose={() => {
        setAmount('')
        onClose()
      }}
      title={goal ? `Top up · ${goal.name}` : ''}
      footer={
        <button
          type="button"
          disabled={!(parseFloat(amount) > 0)}
          onClick={() => {
            const val = parseFloat(amount)
            if (val > 0) {
              onAdd(val)
              setAmount('')
            }
          }}
          className="btn-primary w-full py-3.5 text-base"
        >
          Save {formatMoney(parseFloat(amount) || 0, preferences.currency)}
        </button>
      }
    >
      <div className="flex flex-col gap-5">
        {goal && remaining > 0 && (
          <div className="rounded-xl bg-white/[0.03] px-3.5 py-3 text-sm text-slate-400">
            {formatMoney(remaining, preferences.currency)} to reach your target.
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {quickAmounts.map((a) => (
            <Pill key={a} active={parseFloat(amount) === a} onClick={() => setAmount(String(a))}>
              {formatMoney(a, preferences.currency)}
            </Pill>
          ))}
        </div>
        <input
          type="number"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Amount to add…"
          className="input tnum text-lg"
          autoFocus
        />
        <p className="text-2xs leading-relaxed text-slate-600">
          Topping up logs a “savings” expense so your ledger stays honest — small wins compound.
        </p>
      </div>
    </Sheet>
  )
}

function DeleteConfirm({
  goal,
  onClose,
  onConfirm,
}: {
  goal?: { name: string }
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <Sheet open={Boolean(goal)} onClose={onClose} title="Delete bucket?" size="sm" footer={
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={onClose} className="btn-ghost py-3 text-base">Keep it</button>
        <button type="button" onClick={onConfirm} className="btn-danger py-3 text-base"><X size={16} /> Delete</button>
      </div>
    }>
      <p className="text-sm leading-relaxed text-slate-400">
        “{goal?.name}” and its contribution history will be removed. You can always create it again later.
      </p>
    </Sheet>
  )
}
