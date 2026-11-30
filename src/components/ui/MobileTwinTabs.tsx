import { useNavigate } from 'react-router-dom'
import { triggerHaptic } from '../../utils/haptics'
import { cx } from './primitives'

interface TabOption {
  label: string
  to: string
  active: boolean
  count?: number | string
}

interface MobileTwinTabsProps {
  tabs: [TabOption, TabOption]
  className?: string
}

export function MobileTwinTabs({ tabs, className }: MobileTwinTabsProps) {
  const navigate = useNavigate()

  return (
    <div
      className={cx(
        'flex w-full items-center rounded-2xl border border-white/[0.08] bg-white/[0.03] p-1 backdrop-blur-md sm:hidden',
        className,
      )}
    >
      {tabs.map((tab) => (
        <button
          key={tab.to}
          type="button"
          onClick={() => {
            if (!tab.active) {
              triggerHaptic('light')
              navigate(tab.to)
            }
          }}
          className={cx(
            'flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all duration-200 active:scale-[0.98]',
            tab.active
              ? 'bg-accent text-ink-950 shadow-md font-bold'
              : 'text-slate-400 hover:text-slate-200',
          )}
        >
          <span>{tab.label}</span>
          {tab.count !== undefined && (
            <span
              className={cx(
                'rounded-full px-1.5 py-0.2 text-[10px] font-bold leading-tight',
                tab.active ? 'bg-ink-950/20 text-ink-950' : 'bg-white/[0.08] text-slate-400',
              )}
            >
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
