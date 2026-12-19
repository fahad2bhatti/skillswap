import { animate, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

/**
 * A number that counts up from 0 the first time it scrolls into view, then counts to each new
 * value (e.g. after a session is confirmed). Reduced motion shows the value straight away.
 */
export function CountUp({ value, suffix = '', decimals = 0 }: { value: number; suffix?: string; decimals?: number }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  const seen = useInView(ref, { once: true, margin: '-20px' })
  const [shown, setShown] = useState(reduce ? value : 0)
  const from = useRef(reduce ? value : 0)

  useEffect(() => {
    if (!seen && !reduce) return
    if (from.current === value) return setShown(value)
    const start = from.current
    from.current = value
    if (reduce) return setShown(value)
    const first = start === 0
    const controls = animate(start, value, {
      duration: first ? Math.min(1.2, 0.4 + Math.abs(value) / 60) : 0.35,
      ease: 'easeOut',
      onUpdate: (v) => setShown(v),
    })
    return () => controls.stop()
  }, [value, reduce, seen])

  const text = decimals ? shown.toFixed(decimals) : String(Math.round(shown))
  return (
    <span ref={ref} className="tabular-nums">
      {text}
      {suffix}
    </span>
  )
}
