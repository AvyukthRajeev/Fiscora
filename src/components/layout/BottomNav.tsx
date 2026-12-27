import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { House, ReceiptText, Lightbulb, Plus, MoreHorizontal } from 'lucide-react'
import { cx } from '../ui/primitives'
import { triggerHaptic } from '../../utils/haptics'

// ---------------------------------------------------------------------------
// Mobile bottom dock — 5 stations with an elevated center "+" action button
// and safe-area padding for iOS home indicator and Android navigation bar.
// ---------------------------------------------------------------------------

interface BottomNavProps {
  onOpenMore: () => void
}

export function BottomNav({ onOpenMore }: BottomNavProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const isAddActive = location.pathname === '/add'

  const handleTabClick = () => {
    triggerHaptic('light')
  }

  const handleAddClick = () => {
    triggerHaptic('medium')
    navigate('/add')
  }

  const handleMoreClick = () => {
    triggerHaptic('selection')
    onOpenMore()
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 bg-ink-950/92 backdrop-blur-2xl border-t border-white/[0.1] shadow-[0_-10px_36px_rgba(0,0,0,0.75)]">
      <div className="flex items-center justify-around px-2 pt-1.5 pb-[max(env(safe-area-inset-bottom,0px),6px)]">
        {/* Tab 1: Home */}
        <NavLink
          to="/"
          end
          onClick={handleTabClick}
          className={({ isActive }) =>
            cx(
              'flex flex-1 flex-col items-center gap-1 py-1 text-2xs font-medium transition-colors duration-200',
              isActive ? 'text-accent' : 'text-slate-500 hover:text-slate-300',
            )
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={cx(
                  'flex h-7 w-12 items-center justify-center rounded-full transition-all duration-200',
                  isActive && 'bg-accent/15 shadow-[0_0_14px_-2px_rgb(var(--accent)/0.55)]',
                )}
              >
                <House size={19} strokeWidth={isActive ? 2.3 : 1.8} />
              </span>
              <span className="text-[11px] font-medium tracking-tight">Home</span>
            </>
          )}
        </NavLink>

        {/* Tab 2: Track */}
        <NavLink
          to="/transactions"
          onClick={handleTabClick}
          className={({ isActive }) =>
            cx(
              'flex flex-1 flex-col items-center gap-1 py-1 text-2xs font-medium transition-colors duration-200',
              isActive ? 'text-accent' : 'text-slate-500 hover:text-slate-300',
            )
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={cx(
                  'flex h-7 w-12 items-center justify-center rounded-full transition-all duration-200',
                  isActive && 'bg-accent/15 shadow-[0_0_14px_-2px_rgb(var(--accent)/0.55)]',
                )}
              >
                <ReceiptText size={19} strokeWidth={isActive ? 2.3 : 1.8} />
              </span>
              <span className="text-[11px] font-medium tracking-tight">Track</span>
            </>
          )}
        </NavLink>

        {/* Center Station: Elevated Quick Add Button */}
        <div className="flex flex-1 items-center justify-center -mt-5">
          <button
            type="button"
            onClick={handleAddClick}
            aria-label="Add transaction"
            className={cx(
              'fab flex h-13 w-13 items-center justify-center rounded-2xl shadow-xl transition-all duration-200 active:scale-95',
              isAddActive ? 'ring-2 ring-white/50 scale-105' : '',
            )}
            style={{
              boxShadow:
                '0 0 24px -2px rgb(var(--accent) / 0.65), 0 8px 16px -4px rgb(0 0 0 / 0.5)',
            }}
          >
            <Plus size={26} strokeWidth={2.8} className="text-ink-950" />
          </button>
        </div>

        {/* Tab 3: Insights */}
        <NavLink
          to="/insights"
          onClick={handleTabClick}
          className={({ isActive }) =>
            cx(
              'flex flex-1 flex-col items-center gap-1 py-1 text-2xs font-medium transition-colors duration-200',
              isActive ? 'text-accent' : 'text-slate-500 hover:text-slate-300',
            )
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={cx(
                  'flex h-7 w-12 items-center justify-center rounded-full transition-all duration-200',
                  isActive && 'bg-accent/15 shadow-[0_0_14px_-2px_rgb(var(--accent)/0.55)]',
                )}
              >
                <Lightbulb size={19} strokeWidth={isActive ? 2.3 : 1.8} />
              </span>
              <span className="text-[11px] font-medium tracking-tight">Insights</span>
            </>
          )}
        </NavLink>

        {/* Tab 4: More / Hub */}
        <button
          type="button"
          onClick={handleMoreClick}
          className="flex flex-1 flex-col items-center gap-1 py-1 text-2xs font-medium text-slate-500 transition-colors duration-200 hover:text-slate-300 active:text-accent"
        >
          <span className="flex h-7 w-12 items-center justify-center rounded-full transition-all duration-200">
            <MoreHorizontal size={20} strokeWidth={2} />
          </span>
          <span className="text-[11px] font-medium tracking-tight">More</span>
        </button>
      </div>
    </nav>
  )
}

