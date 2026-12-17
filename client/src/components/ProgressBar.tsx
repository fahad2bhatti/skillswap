import { motion } from 'motion/react'
import { cn } from '@/lib/utils'

type Props = { value: number; label: string; className?: string; tone?: 'primary' | 'learn' }

/** 0–100. Animates with a transform, not width. */
export function ProgressBar({ value, label, className, tone = 'primary' }: Props) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-border', className)}
    >
      <motion.div
        className={cn('h-full origin-left rounded-full', tone === 'learn' ? 'bg-learn' : 'bg-primary')}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: v / 100 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      />
    </div>
  )
}
