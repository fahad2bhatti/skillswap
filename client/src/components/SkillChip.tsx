import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type ChipTone = 'teach' | 'learn' | 'neutral' | 'warn' | 'success'

export const chipTones: Record<ChipTone, string> = {
  teach: 'bg-teach-bg text-teach',
  learn: 'bg-learn-bg text-learn',
  neutral: 'bg-secondary text-secondary-foreground',
  warn: 'bg-warn-bg text-warn',
  success: 'bg-success-bg text-success',
}

export function SkillChip({ tone = 'neutral', children, className }: { tone?: ChipTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', chipTones[tone], className)}>
      {children}
    </span>
  )
}
