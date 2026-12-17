import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'

const KEY = 'ss_splash_seen'

/**
 * First visit in a session: the logo, a 0 → 100% progress line, then the two
 * curtains split to reveal the page. About one second, click to skip, and
 * never shown again in the same tab session or with reduced motion.
 */
export function Splash() {
  const [show, setShow] = useState(() => {
    try {
      return !sessionStorage.getItem(KEY) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch {
      return false
    }
  })
  const [pct, setPct] = useState(0)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!show) return
    try {
      sessionStorage.setItem(KEY, '1')
    } catch {
      // Private mode: the splash just shows again next time.
    }
    const start = performance.now()
    let raf = requestAnimationFrame(function step(now) {
      const p = Math.min(100, Math.round(((now - start) / 800) * 100))
      setPct(p)
      if (p < 100) raf = requestAnimationFrame(step)
      else setTimeout(() => setOpen(true), 120)
    })
    return () => cancelAnimationFrame(raf)
  }, [show])

  if (!show) return null
  const ease = [0.76, 0, 0.24, 1] as const

  return (
    <div className="fixed inset-0 z-[100]">
      <motion.div
        className="absolute inset-x-0 top-0 h-1/2 bg-[#0B2F3A]"
        animate={open ? { y: '-100%' } : { y: 0 }}
        transition={{ duration: 0.7, ease }}
        onAnimationComplete={() => open && setShow(false)}
      />
      <motion.div className="absolute inset-x-0 bottom-0 h-1/2 bg-[#0B2F3A]" animate={open ? { y: '100%' } : { y: 0 }} transition={{ duration: 0.7, ease }} />
      {!open && (
        <button type="button" onClick={() => setOpen(true)} className="absolute inset-0 z-10 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-inset" aria-label="Skip intro" autoFocus />
      )}
      <AnimatePresence>
        {!open && (
          <motion.div
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-6"
            aria-hidden
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.25 }}
          >
            <img src="/skillswap-mark.png" alt="" width={72} height={72} className="size-18" />
            <div className="h-[3px] w-56 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-gradient-to-r from-[#22C3E6] via-[#7046D8] to-[#FF7A6B]" style={{ width: `${pct}%` }} />
            </div>
            <span className="font-mono text-sm tracking-[0.3em] text-white/70 tabular-nums">{String(pct).padStart(2, '0')}%</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
