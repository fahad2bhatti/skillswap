import { motion } from 'motion/react'
import { CountUp } from './CountUp'

type Props = { value: number; label: string; size?: number }

/** Circular percent ring (match score, trust score). Fills 0 → value on mount. */
export function MatchRing({ value, label, size = 64 }: Props) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div className="relative flex-none" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${v}%`}>
      <svg viewBox="0 0 120 120" width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx="60" cy="60" r="48" fill="none" stroke="var(--border)" strokeWidth="12" />
        <motion.circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          stroke="var(--primary)"
          strokeWidth="12"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: v / 100 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-bold" style={{ fontSize: size * 0.24 }} aria-hidden>
        <CountUp value={v} suffix="%" />
      </span>
    </div>
  )
}
