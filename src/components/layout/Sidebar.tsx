import { NavLink, useNavigate } from 'react-router-dom'
import {
  House,
  ReceiptText,
  Lightbulb,
  FileText,
  PiggyBank,
  Coins,
  Settings,
  Plus,
  Sparkles,
  Flame,
  Users,
} from 'lucide-react'
import { useStore } from '../../store/useStore'
import { PersonalityIcon } from '../ui/PersonalityIcon'
import { cx } from '../ui/primitives'
import { Counter } from '../ui/Counter'
import { monthKey } from '../../utils/date'
import { monthTotals, monthIncomeFromSources } from '../../utils/analytics'
import { money } from '../../utils/money'
import { computePersonality } from '../../utils/personality'
import { Logo } from '../ui/Logo'

const NAV = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/transactions', label: 'Transactions', icon: ReceiptText, end: false },
  { to: '/burnout', label: 'Runway Forecast', icon: Flame, end: false },
  { to: '/debts', label: 'Debts & Splits', icon: Users, end: false },
  { to: '/insights', label: 'Insights', icon: Lightbulb, end: false },
  { to: '/reports', label: 'Reports', icon: FileText, end: false },
  { to: '/savings', label: 'Savings', icon: Coins, end: false },
  { to: '/goals', label: 'Goals', icon: PiggyBank, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
]

export function Sidebar() {
  const navigate = useNavigate()
  const profile = useStore((s) => s.profile)
  const transactions = useStore((s) => s.transactions)
  const incomeSources = useStore((s) => s.incomeSources)
  const preferences = useStore((s) => s.preferences)
  const month = monthKey(new Date())

  const totals = monthTotals(transactions, month)
  const totalBalance = money(totals.income + monthIncomeFromSources(incomeSources, month) - totals.expenses)
  const personality = computePersonality(transactions, month)

  return (
    <aside className="fixed inset-y-3 left-3 z-30 hidden w-[264px] flex-col p-5 lg:flex glass-heavy rounded-2xl">
      <div className="px-1">
        <Logo size="md" subtitle="Money companion" />
      </div>

      <nav className="mt-8 flex flex-col gap-1">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cx(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-accent/12 text-accent'
                  : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200',
              )
            }
          >
            <item.icon size={18} strokeWidth={2} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        <button
          type="button"
          onClick={() => navigate('/add')}
          className="btn-primary w-full py-3"
        >
          <Plus size={18} /> Add Transaction
        </button>

        <div className="card p-4">
          <div className="flex items-center gap-2 text-2xs font-semibold uppercase tracking-[0.14em] text-slate-500">
            <Sparkles size={12} className="text-accent" />
            This month
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-display text-xl font-bold tracking-tight text-accent tnum">
              <Counter value={totalBalance} currency={preferences.currency} />
            </span>
            <span className="text-2xs text-slate-500">left</span>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-2">
            <PersonalityIcon iconKey={personality.iconKey} size={16} className="shrink-0 text-slate-500" />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-slate-200">{personality.title}</div>
              <div className="truncate text-2xs text-slate-500">
                {profile ? `${profile.name} · ${profile.campus ?? 'campus'}` : 'your profile'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}
