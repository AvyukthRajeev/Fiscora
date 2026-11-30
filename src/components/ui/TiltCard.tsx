import { useRef, type ReactNode } from 'react'
import { cx } from './primitives'

// ---------------------------------------------------------------------------
// TiltCard — a card that rotates in 3D toward the cursor and catches a soft
// glare highlight. Disabled automatically on touch devices (where there is no
// hover) so it never feels broken on phones.
// ---------------------------------------------------------------------------

export function TiltCard({
  children,
  className,
  intensity = 8,
  glare = true,
}: {
  children: ReactNode
  className?: string
  intensity?: number
  glare?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)

  const onMove = (e: React.MouseEvent) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const rx = (0.5 - py) * intensity
    const ry = (px - 0.5) * intensity
    el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`
    el.style.setProperty('--gx', `${px * 100}%`)
    el.style.setProperty('--gy', `${py * 100}%`)
  }

  const onLeave = () => {
    const el = ref.current
    if (!el) return
    el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0)'
  }

  return (
    <div className={cx('tilt-wrap', className)}>
      <div
        ref={ref}
        className="tilt-card h-full w-full"
        onMouseMove={onMove}
        onMouseLeave={onLeave}
      >
        <div className="relative h-full w-full">
          {children}
          {glare && <div className="tilt-glare" aria-hidden="true" />}
        </div>
      </div>
    </div>
  )
}
