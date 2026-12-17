/**
 * Celebration sparks on a full-screen canvas: each particle follows gravity
 * (vy += 0.24) and air drag (vx *= 0.985), then fades out. The canvas only
 * runs while sparks are alive and is skipped for prefers-reduced-motion.
 */

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string }

// The logo's gradient: cyan, teal, violet, coral, gold.
const BRAND = ['#22C3E6', '#0E7490', '#6D3FD1', '#FF7A6B', '#E5B85C', '#1FD1A1']
export const GOLD = ['#C5A46D', '#E5D3B3', '#F2C46B', '#B98A3E']

let canvas: HTMLCanvasElement | null = null
let ctx: CanvasRenderingContext2D | null = null
let sparks: Spark[] = []
let frame = 0

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function ensureCanvas() {
  if (canvas) return
  canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '9999' })
  document.body.appendChild(canvas)
  ctx = canvas.getContext('2d')
  resize()
  window.addEventListener('resize', resize)
}

function resize() {
  if (!canvas || !ctx) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = window.innerWidth * dpr
  canvas.height = window.innerHeight * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function tick() {
  if (!ctx || !canvas) return
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
  sparks = sparks.filter((s) => s.life < s.max && s.y < window.innerHeight + 40)
  for (const s of sparks) {
    s.vy += 0.24
    s.vx *= 0.985
    s.vy *= 0.985
    s.x += s.vx
    s.y += s.vy
    s.life++
    const alpha = 1 - s.life / s.max
    ctx.globalAlpha = alpha
    ctx.fillStyle = s.color
    // A short streak in the direction of travel reads as a spark, not a dot.
    ctx.beginPath()
    ctx.ellipse(s.x, s.y, s.size * 1.8, s.size * 0.7, Math.atan2(s.vy, s.vx), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  frame = sparks.length ? requestAnimationFrame(tick) : 0
  if (!sparks.length) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
}

export function burst(x: number, y: number, { count = 48, colors = BRAND, power = 9 } = {}) {
  if (typeof window === 'undefined' || reduced()) return
  ensureCanvas()
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4
    const speed = power * (0.45 + Math.random() * 0.75)
    sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0,
      max: 50 + Math.random() * 40,
      size: 1.6 + Math.random() * 2.2,
      color: colors[(Math.random() * colors.length) | 0]!,
    })
  }
  if (!frame) frame = requestAnimationFrame(tick)
}

/** Sparks from the middle of an element (a button that was just pressed). */
export function burstFrom(el: Element | null | undefined, options?: Parameters<typeof burst>[2]) {
  if (!el) return
  const r = el.getBoundingClientRect()
  burst(r.left + r.width / 2, r.top + r.height / 2, options)
}
