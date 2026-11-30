import { useEffect, useRef, useState } from 'react'
import { formatMoney } from '../../utils/money'

// ---------------------------------------------------------------------------
// Counter — animates a monetary value with a smooth ease-out count-up each
// time the number changes. Numbers feel alive instead of snapping.
// ---------------------------------------------------------------------------

export function Counter({
  value,
  currency,
  className,
  duration = 700,
}: {
  value: number
  currency: string
  className?: string
  duration?: number
}) {
  const [display, setDisplay] = useState(value)
  const fromRef = useRef(value)

  useEffect(() => {
    const from = fromRef.current
    if (from === value) return
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3)
      const current = from + (value - from) * eased
      setDisplay(current)
      if (t < 1) {
        raf = requestAnimationFrame(tick)
      } else {
        fromRef.current = value
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])

  return <span className={className}>{formatMoney(display, currency)}</span>
}
