import { motion } from 'motion/react'
import type { SwapStatus } from '@/api/types'
import { chipTones, type ChipTone } from '@/components/SkillChip'
import { cn } from '@/lib/utils'

const LABELS: Record<SwapStatus, [string, ChipTone]> = {
  pending: ['Pending', 'warn'],
  accepted: ['Contract to sign', 'teach'],
  active: ['In progress', 'success'],
  completed: ['Completed', 'success'],
  declined: ['Declined', 'neutral'],
  cancelled: ['Cancelled', 'neutral'],
}

/** Pops (spring) whenever the status changes, e.g. pending → accepted. */
export function StatusChip({ status }: { status: SwapStatus }) {
  const [label, tone] = LABELS[status]
  return (
    <motion.span
      key={status}
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 22 }}
      className={cn('inline-flex flex-none items-center rounded-full px-2.5 py-1 text-xs font-semibold', chipTones[tone])}
    >
      {label}
    </motion.span>
  )
}
