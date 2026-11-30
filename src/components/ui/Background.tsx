import { useEffect, useRef, useState } from 'react'

function useAccent(): [number, number, number] {
  const [rgb, setRgb] = useState<[number, number, number]>([16, 185, 129])
  useEffect(() => {
    const read = () => {
      try {
        const v = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()
        const p = v.split(/\s+/).map(Number)
        if (p.length >= 3 && p.every((n) => !isNaN(n))) setRgb(p as [number, number, number])
      } catch { /* */ }
    }
    read()
    const obs = new MutationObserver(read)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-accent'] })
    return () => obs.disconnect()
  }, [])
  return rgb
}

// ─── 3D math ─────────────────────────────────────────────────────────

type V3 = [number, number, number]

function rotY(v: V3, a: number): V3 {
  const c = Math.cos(a), s = Math.sin(a)
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]
}
function rotX(v: V3, a: number): V3 {
  const c = Math.cos(a), s = Math.sin(a)
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]
}
function proj(v: V3, fov: number, cx: number, cy: number) {
  const sc = fov / (fov + v[2])
  return [cx + v[0] * sc, cy + v[1] * sc, sc] as [number, number, number]
}
function depth01(z: number, spread: number) {
  return Math.max(0, Math.min(1, (z + spread) / (spread * 2)))
}

// ─── geometry ────────────────────────────────────────────────────────

const PHI = (1 + Math.sqrt(5)) / 2

// Icosahedron — 12 vertices, 30 edges (richer than octahedron, still clean)
const ICO_V: V3[] = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map((v) => {
  const l = Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2)
  return [v[0] / l, v[1] / l, v[2] / l] as V3
})

const ICO_E = [
  [0,1],[0,5],[0,11],[0,7],[0,10],
  [1,5],[1,7],[1,8],[1,9],
  [2,3],[2,4],[2,6],[2,10],[2,11],
  [3,4],[3,6],[3,8],[3,9],
  [4,5],[4,9],[4,11],
  [5,9],[5,11],
  [6,7],[6,8],[6,10],
  [7,8],[7,10],
  [8,9],
  [10,11],
]

// Tetrahedron — 4 vertices, 6 edges (simpler, used as satellite)
const TET_V: V3[] = [
  [0, 1, 0],
  [0, -0.333, 0.943],
  [-0.816, -0.333, -0.471],
  [0.816, -0.333, -0.471],
]
const TET_E: [number, number][] = [[0,1],[0,2],[0,3],[1,2],[2,3],[3,1]]

// ─── canvas engine ───────────────────────────────────────────────────

function drawShape(
  ctx: CanvasRenderingContext2D,
  verts: V3[],
  edges: [number, number][],
  radius: number,
  rx: number, ry: number,
  fov: number, cx: number, cy: number,
  rgb: [number, number, number],
  alpha: number,
  glow: boolean,
) {
  const [r, g, b] = rgb
  const transformed = verts.map((v) => {
    let p: V3 = [v[0] * radius, v[1] * radius, v[2] * radius]
    p = rotY(p, ry)
    p = rotX(p, rx)
    return p
  })
  const projected = transformed.map((v) => proj(v, fov, cx, cy))

  const spread = radius * 1.2

  // glow pass
  if (glow) {
    ctx.shadowColor = `rgba(${r},${g},${b},${alpha * 0.5})`
    ctx.shadowBlur = 10
  }

  // draw edges
  ctx.lineWidth = 1
  for (const [i, j] of edges) {
    const a = projected[i]
    const b_ = projected[j]
    const avgZ = (transformed[i][2] + transformed[j][2]) / 2
    const da = depth01(avgZ, spread) * alpha
    if (da < 0.01) continue
    ctx.strokeStyle = `rgba(${r},${g},${b},${da})`
    ctx.beginPath()
    ctx.moveTo(a[0], a[1])
    ctx.lineTo(b_[0], b_[1])
    ctx.stroke()
  }

  ctx.shadowBlur = 0

  // draw vertices as small dots
  for (let i = 0; i < projected.length; i++) {
    const p = projected[i]
    const da = depth01(transformed[i][2], spread) * alpha * 0.8
    if (da < 0.02) continue
    ctx.beginPath()
    ctx.arc(p[0], p[1], 1.5 * p[2], 0, Math.PI * 2)
    ctx.fillStyle = `rgba(${r},${g},${b},${da})`
    ctx.fill()
  }
}

function drawPlane(
  ctx: CanvasRenderingContext2D,
  corners: V3[],
  radius: number,
  rx: number, ry: number, rz: number,
  fov: number, cx: number, cy: number,
  rgb: [number, number, number],
  fillAlpha: number,
  strokeAlpha: number,
) {
  const [r, g, b] = rgb
  const transformed = corners.map((v) => {
    let p: V3 = [v[0] * radius, v[1] * radius, v[2] * radius]
    p = rotY(p, ry)
    p = rotX(p, rx)
    // rz rotation for planes
    const cz = Math.cos(rz), sz = Math.sin(rz)
    p = [p[0] * cz - p[1] * sz, p[0] * sz + p[1] * cz, p[2]]
    return p
  })
  const projected = transformed.map((v) => proj(v, fov, cx, cy))

  // filled face
  ctx.beginPath()
  ctx.moveTo(projected[0][0], projected[0][1])
  for (let i = 1; i < projected.length; i++) {
    ctx.lineTo(projected[i][0], projected[i][1])
  }
  ctx.closePath()
  ctx.fillStyle = `rgba(${r},${g},${b},${fillAlpha})`
  ctx.fill()

  // border
  ctx.strokeStyle = `rgba(${r},${g},${b},${strokeAlpha})`
  ctx.lineWidth = 0.8
  ctx.stroke()
}

// ─── main React component ────────────────────────────────────────────

export function Background() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rgb = useAccent()
  const rafRef = useRef(0)
  const timeRef = useRef(0)
  const mouseRef = useRef({ x: 0.5, y: 0.5 })
  const scrollRef = useRef(0)

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      scrollRef.current = max > 0 ? scrollY / max : 0
    }
    addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }
    }
    addEventListener('mousemove', onMove)
    return () => removeEventListener('mousemove', onMove)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })!
    const dpr = Math.min(devicePixelRatio || 1, 2)

    const resize = () => {
      canvas.width = innerWidth * dpr
      canvas.height = innerHeight * dpr
      canvas.style.width = `${innerWidth}px`
      canvas.style.height = `${innerHeight}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    addEventListener('resize', resize)

    // satellite positions (4 tetrahedra orbiting the icosahedron)
    const satellites = Array.from({ length: 5 }, (_, i) => ({
      angle: (i / 5) * Math.PI * 2,
      dist: 1.8 + Math.random() * 0.8,
      speed: 0.08 + Math.random() * 0.06,
      tilt: (Math.random() - 0.5) * 0.5,
      scale: 0.15 + Math.random() * 0.12,
    }))

    // planes (3 rectangular glass planes at different angles)
    const planes = [
      { corners: [[-1,-0.6,0],[1,-0.6,0],[1,0.6,0],[-1,0.6,0]] as V3[], dist: 2.2, rx: 0.3, ry: 0, rz: 0.4, scale: 1.4 },
      { corners: [[-1,-0.5,0],[1,-0.5,0],[1,0.5,0],[-1,0.5,0]] as V3[], dist: 1.8, rx: -0.2, ry: 0.5, rz: -0.3, scale: 1.1 },
      { corners: [[-1,-0.4,0],[1,-0.4,0],[1,0.4,0],[-1,0.4,0]] as V3[], dist: 2.6, rx: 0.1, ry: -0.3, rz: 0.6, scale: 1.6 },
    ]

    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(now - last, 50) * 0.001
      last = now
      timeRef.current += dt
      const t = timeRef.current

      const w = innerWidth, h = innerHeight
      const cx = w / 2, cy = h / 2
      const fov = 500

      // mouse influence
      const mx = (mouseRef.current.x - 0.5) * 0.6
      const my = (mouseRef.current.y - 0.5) * 0.4

      // scroll influence (read from ref so effect doesn't re-run on scroll)
      const sc = scrollRef.current * 0.4

      // base rotation
      const ry = t * 0.15 + mx
      const rx = my + sc * 0.3

      // clear
      ctx.fillStyle = '#080B10'
      ctx.fillRect(0, 0, w, h)

      // central ambient glow
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.4)
      glow.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.08)`)
      glow.addColorStop(0.5, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.03)`)
      glow.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w, h)

      // draw glass planes (back to front by dist)
      for (const plane of [...planes].sort((a, b) => b.dist - a.dist)) {
        drawPlane(
          ctx, plane.corners, Math.min(w, h) * 0.25 * plane.scale,
          plane.rx + sc * 0.1, plane.ry + t * 0.04, plane.rz,
          fov, cx, cy,
          rgb, 0.03, 0.08,
        )
      }

      // draw satellite tetrahedra
      for (const sat of satellites) {
        const sa = sat.angle + t * sat.speed
        const sx = Math.cos(sa) * sat.dist * Math.min(w, h) * 0.15
        const sy = Math.sin(sa) * sat.dist * Math.min(w, h) * 0.08 + sat.tilt * 100
        ctx.save()
        ctx.translate(sx, sy)
        drawShape(
          ctx, TET_V, TET_E as [number, number][],
          Math.min(w, h) * sat.scale,
          t * 0.3 + sat.tilt, t * 0.2,
          fov, 0, 0,
          rgb, 0.2, false,
        )
        ctx.restore()
      }

      // draw main icosahedron (the centerpiece)
      drawShape(
        ctx, ICO_V, ICO_E as [number, number][],
        Math.min(w, h) * 0.2,
        rx, ry,
        fov, cx, cy,
        rgb, 0.45, true,
      )

      // draw a second, larger, more transparent icosahedron (counter-rotating)
      drawShape(
        ctx, ICO_V, ICO_E as [number, number][],
        Math.min(w, h) * 0.35,
        rx * 0.5, -ry * 0.6,
        fov, cx, cy,
        rgb, 0.12, false,
      )

      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(rafRef.current)
      removeEventListener('resize', resize)
    }
  }, [rgb])

  return (
    <div className="fixed inset-0 z-[-2] pointer-events-none" aria-hidden="true">
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  )
}
