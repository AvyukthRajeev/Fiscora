import { useEffect, useState } from 'react'

// ---------------------------------------------------------------------------
// Scroll hook — returns a normalised progress (0→1) and the raw scrollY.
// Fires at rAF rate so it stays smooth without throttling.
// ---------------------------------------------------------------------------

export function useScroll() {
  const [state, setState] = useState({ scrollY: 0, progress: 0 })

  useEffect(() => {
    let raf = 0
    const tick = () => {
      const y = window.scrollY || window.pageYOffset
      const max = document.documentElement.scrollHeight - window.innerHeight
      setState({ scrollY: y, progress: max > 0 ? Math.min(1, y / max) : 0 })
    }
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(tick)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    tick()
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  return state
}
