import { cx } from './primitives'

interface LogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  withText?: boolean
  subtitle?: string
}

const SIZE_MAP = {
  xs: { box: 'h-7 w-7 rounded-lg', icon: 16, text: 'text-sm', sub: 'text-[9px]' },
  sm: { box: 'h-8 w-8 rounded-xl', icon: 18, text: 'text-base', sub: 'text-2xs' },
  md: { box: 'h-10 w-10 rounded-xl', icon: 22, text: 'text-lg', sub: 'text-2xs' },
  lg: { box: 'h-12 w-12 rounded-2xl', icon: 28, text: 'text-xl', sub: 'text-xs' },
  xl: { box: 'h-14 w-14 rounded-2xl', icon: 32, text: 'text-2xl', sub: 'text-xs' },
}

export function LogoMark({
  size = 'md',
  className,
}: {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}) {
  const conf = SIZE_MAP[size] || SIZE_MAP.md

  return (
    <div
      className={cx(
        'group relative flex items-center justify-center select-none shrink-0 transition-transform duration-300 hover:scale-105',
        conf.box,
        className,
      )}
      style={{
        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.02) 100%), #0B1017',
        boxShadow:
          'inset 0 1px 1px 0 rgba(255, 255, 255, 0.25), inset 0 -1px 1px 0 rgba(0, 0, 0, 0.4), 0 4px 16px -3px rgb(var(--accent) / 0.35)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
      }}
    >
      {/* Outer ambient pulse ring */}
      <div
        className="pointer-events-none absolute -inset-0.5 rounded-[inherit] opacity-40 blur-[2px] transition-opacity group-hover:opacity-75"
        style={{
          background: 'linear-gradient(135deg, rgb(var(--accent-soft)), rgb(var(--accent) / 0.2))',
          zIndex: -1,
        }}
      />

      {/* Stylized Modern "F" Monogram Vector */}
      <svg
        width={conf.icon}
        height={conf.icon}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_2px_6px_rgb(var(--accent)/0.5)]"
      >
        <defs>
          <linearGradient id="fiscora-logo-grad-primary" x1="6" y1="5" x2="26" y2="27" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="rgb(var(--accent-soft, 52 211 153))" />
            <stop offset="60%" stopColor="rgb(var(--accent, 16 185 129))" />
            <stop offset="100%" stopColor="rgb(var(--accent, 16 185 129) / 0.85)" />
          </linearGradient>

          <linearGradient id="fiscora-logo-grad-secondary" x1="14" y1="13" x2="25" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="50%" stopColor="rgb(var(--accent-soft, 52 211 153))" />
            <stop offset="100%" stopColor="rgb(var(--accent, 16 185 129))" />
          </linearGradient>

          <linearGradient id="fiscora-logo-spark" x1="22" y1="5" x2="28" y2="11" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="rgb(var(--accent-soft, 52 211 153))" />
          </linearGradient>
        </defs>

        {/* Vertical primary spine with chamfered futuristic geometry */}
        <path
          d="M7.5 7.5C7.5 6.4 8.4 5.5 9.5 5.5H12C13.1 5.5 14 6.4 14 7.5V24.5C14 25.6 13.1 26.5 12 26.5H9.5C8.4 26.5 7.5 25.6 7.5 24.5V7.5Z"
          fill="url(#fiscora-logo-grad-primary)"
        />

        {/* Top aerodynamic growth fin */}
        <path
          d="M12.5 5.5H22C23.2 5.5 24.3 6.2 24.8 7.3L26.3 10.3C26.7 11.2 26.1 12.2 25.1 12.2H12.5V5.5Z"
          fill="url(#fiscora-logo-grad-primary)"
        />

        {/* Middle velocity bar / upward shard */}
        <path
          d="M12.5 14H20.5C21.7 14 22.8 14.8 23.2 16L23.8 17.8C24.2 18.9 23.4 20 22.2 20H12.5V14Z"
          fill="url(#fiscora-logo-grad-secondary)"
        />

        {/* Dynamic luminous financial growth spark / beacon */}
        <path
          d="M26 4L26.7 6.3L29 7L26.7 7.7L26 10L25.3 7.7L23 7L25.3 6.3L26 4Z"
          fill="url(#fiscora-logo-spark)"
          className="animate-pulse"
        />
      </svg>
    </div>
  )
}

export function Logo({
  size = 'md',
  className,
  withText = true,
  subtitle = 'Money companion',
}: LogoProps) {
  const conf = SIZE_MAP[size] || SIZE_MAP.md

  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <LogoMark size={size} />
      {withText && (
        <div className="flex flex-col">
          <div className={cx('font-display font-bold tracking-tight text-slate-100 flex items-center gap-1', conf.text)}>
            <span>Fiscora</span>
          </div>
          {subtitle && (
            <div className={cx('font-medium uppercase tracking-[0.16em] text-slate-500', conf.sub)}>
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
