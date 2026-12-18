import { useEffect, useRef, useState } from 'react'
import { SkillLogo } from './SkillLogo'

const SKILLS = [
  'Flutter', 'React', 'Python', 'Node.js', 'TypeScript', 'Docker', 'Kotlin', 'Swift', 'Next.js',
  'Go', 'Java', 'PostgreSQL', 'Django', 'Figma', 'Tailwind CSS', 'Dart', 'MongoDB', 'Laravel',
]
const SLOTS = 6
const SPEED = 0.32 // radians per second

/**
 * Skill logos that orbit the hero knot on a tilted ellipse. Each chip swaps to the next skill
 * while it passes behind the knot, so new skills keep arriving one by one. The orbit leans with
 * the mouse, pauses while a chip is hovered, and stands still for reduced motion.
 */
export function SkillOrbit({ pointerRef, className }: { pointerRef?: { current: { x: number; y: number } }; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const chips = useRef<(HTMLDivElement | null)[]>([])
  const [names, setNames] = useState(() => SKILLS.slice(0, SLOTS))
  const next = useRef(SLOTS)
  const hovered = useRef(false)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behind = new Array(SLOTS).fill(false)
    let angle = 0
    let last = performance.now()
    let raf = 0
    let lean = { x: 0, y: 0 }

    const place = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      const p = pointerRef?.current ?? { x: 0, y: 0 }
      lean = { x: lean.x + (p.x - lean.x) * 0.06, y: lean.y + (p.y - lean.y) * 0.06 }
      const rx = w * 0.4
      const ry = h * (0.13 + lean.y * 0.06)
      const tilt = -0.12 + lean.x * 0.18
      for (let i = 0; i < SLOTS; i++) {
        const node = chips.current[i]
        if (!node) continue
        const a = angle + (i / SLOTS) * Math.PI * 2
        const depth = Math.sin(a) // 1 = nearest the viewer, -1 = behind the knot
        const ex = Math.cos(a) * rx
        const ey = depth * ry
        const x = w / 2 + ex * Math.cos(tilt) - ey * Math.sin(tilt) + lean.x * 18
        const y = h / 2 + ex * Math.sin(tilt) + ey * Math.cos(tilt) + lean.y * 12
        const s = 0.72 + (depth + 1) * 0.16
        node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`
        node.style.opacity = String(0.35 + (depth + 1) * 0.325)
        node.style.zIndex = depth > 0 ? '3' : '1'
        node.style.filter = depth < -0.2 ? `blur(${(-depth - 0.2) * 2}px)` : 'none'

        // Swap the skill once per lap, at the far side where nobody is looking.
        const isBehind = depth < -0.9
        if (isBehind && !behind[i] && !reduced) {
          const skill = SKILLS[next.current % SKILLS.length]
          next.current++
          setNames((n) => n.map((v, j) => (j === i ? skill : v)))
        }
        behind[i] = isBehind
      }
    }

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!hovered.current) angle += dt * SPEED
      place()
      raf = requestAnimationFrame(loop)
    }

    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf)
      if (e.isIntersecting && !reduced) {
        last = performance.now()
        raf = requestAnimationFrame(loop)
      }
    })
    if (reduced) {
      angle = 0.4
      place()
    } else io.observe(el)
    const onResize = () => place()
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', onResize)
    }
    // pointerRef is a stable ref object; reading .current each frame is the point.
  }, [pointerRef])

  return (
    <div ref={box} className={className} aria-hidden>
      {names.map((name, i) => (
        <div
          key={i}
          ref={(n) => {
            chips.current[i] = n
          }}
          onPointerEnter={() => (hovered.current = true)}
          onPointerLeave={() => (hovered.current = false)}
          className="group absolute top-0 left-0 will-change-transform"
        >
          <div className="flex items-center gap-2 rounded-full border border-white/70 bg-white/85 py-1.5 pr-3.5 pl-1.5 shadow-[0_14px_30px_-16px_rgb(23_32_51/0.45)] backdrop-blur transition-[scale,box-shadow,background-color] duration-200 group-hover:scale-125 group-hover:bg-white group-hover:shadow-[0_18px_40px_-14px_rgb(112_70_216/0.55)]">
            <span key={name} className="orbit-pop flex size-7 items-center justify-center rounded-full bg-secondary sm:size-8">
              <SkillLogo name={name} className="size-4 sm:size-5" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-xs font-bold whitespace-nowrap text-foreground sm:text-sm">{name}</span>
              <span className="hidden text-[11px] font-medium whitespace-nowrap text-teach group-hover:block">Swap or learn with AI</span>
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}
