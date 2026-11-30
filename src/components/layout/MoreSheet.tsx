import { useNavigate } from 'react-router-dom'
import {
  FileText,
  Target,
  PiggyBank,
  Settings,
  Sparkles,
  ChevronRight,
  TrendingUp,
  ReceiptText,
  Flame,
  Users,
} from 'lucide-react'
import { Sheet } from '../ui/Sheet'
import { useStore } from '../../store/useStore'
import { triggerHaptic } from '../../utils/haptics'

interface MoreSheetProps {
  open: boolean
  onClose: () => void
}

export function MoreSheet({ open, onClose }: MoreSheetProps) {
  const navigate = useNavigate()
  const profile = useStore((s) => s.profile)
  const goals = useStore((s) => s.goals)
  const debts = useStore((s) => s.debts || [])
  const transactions = useStore((s) => s.transactions)

  const pendingDebtsCount = debts.filter((d) => d.status === 'pending').length

  const handleNavigate = (path: string) => {
    triggerHaptic('selection')
    onClose()
    navigate(path)
  }

  const items = [
    {
      to: '/debts',
      title: 'Debts & Peer Splits',
      desc: 'Track who owes who, WhatsApp smart nudges & net peer balance',
      icon: Users,
      badge: pendingDebtsCount > 0 ? `${pendingDebtsCount} Pending` : undefined,
      color: 'from-emerald-500/20 to-teal-500/20 text-emerald-300 border-emerald-500/30',
    },
    {
      to: '/burnout',
      title: 'Runway & Burnout Forecast',
      desc: 'Flight path trajectory, daily burn velocity & cliff simulation',
      icon: Flame,
      badge: 'Live Forecast',
      color: 'from-rose-500/20 to-amber-500/20 text-rose-300 border-rose-500/30',
    },
    {
      to: '/reports',
      title: 'Reports & Export',
      desc: 'Monthly breakdowns, category audits & print/PDF export',
      icon: FileText,
      badge: 'Insights',
      color: 'from-amber-500/20 to-orange-500/20 text-amber-300 border-amber-500/30',
    },
    {
      to: '/goals',
      title: 'Financial Goals',
      desc: 'Targets, milestones & automated savings tracking',
      icon: Target,
      badge: `${goals.length} Active`,
      color: 'from-accent/20 to-emerald-500/20 text-accent border-accent/30',
    },
    {
      to: '/savings',
      title: 'Savings & Vaults',
      desc: 'Locked emergency pockets and dedicated reserve vaults',
      icon: PiggyBank,
      color: 'from-violet-500/20 to-indigo-500/20 text-violet-300 border-violet-500/30',
    },
    {
      to: '/transactions',
      title: 'All Transactions',
      desc: 'Search, filter, edit & manage transaction history',
      icon: ReceiptText,
      badge: `${transactions.length}`,
      color: 'from-sky-500/20 to-cyan-500/20 text-sky-300 border-sky-500/30',
    },
    {
      to: '/settings',
      title: 'Settings & Profile',
      desc: 'Currency, accent themes, student budget & account',
      icon: Settings,
      color: 'from-slate-500/20 to-slate-600/20 text-slate-300 border-white/10',
    },
  ]

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-accent" />
          <span>Fiscora Hub</span>
        </div>
      }
      size="md"
    >
      <div className="space-y-4 pb-2">
        {/* User mini badge */}
        <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent font-display font-bold text-sm">
              {profile?.name ? profile.name.charAt(0).toUpperCase() : 'F'}
            </div>
            <div>
              <div className="font-semibold text-sm text-slate-100">{profile?.name || 'Student Treasury'}</div>
              <div className="text-2xs text-slate-400 capitalize">{profile?.campus || 'Student'} • Active Mode</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 rounded-full bg-accent/10 px-2.5 py-1 text-2xs font-semibold text-accent">
            <TrendingUp size={13} />
            <span>Synced</span>
          </div>
        </div>

        {/* Action list */}
        <div className="space-y-2">
          {items.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => handleNavigate(item.to)}
                className="group flex w-full items-center justify-between gap-3.5 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3.5 text-left transition-all duration-200 hover:border-white/[0.15] hover:bg-white/[0.06] active:scale-[0.98]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br ${item.color}`}
                  >
                    <Icon size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-200 group-hover:text-white transition-colors truncate">
                        {item.title}
                      </span>
                      {item.badge ? (
                        <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-3xs font-medium text-slate-300">
                          {item.badge}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-2xs text-slate-400 line-clamp-1">{item.desc}</p>
                  </div>
                </div>
                <ChevronRight
                  size={18}
                  className="shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-300"
                />
              </button>
            )
          })}
        </div>
      </div>
    </Sheet>
  )
}
