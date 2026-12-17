import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

/** Shows the value as-is on first render, then counts to each new value (e.g. after a session is confirmed). */
export function CountUp({ value }: { value: number }) {
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(value)
  const from = useRef(value)

  useEffect(() => {
    if (from.current === value) return
    const start = from.current
    from.current = value
    if (reduce) return setShown(value)
    const controls = animate(start, value, { duration: 0.3, ease: 'easeOut', onUpdate: (v) => setShown(Math.round(v)) })
    return () => controls.stop()
  }, [value, reduce])

  return <>{shown}</>
}
