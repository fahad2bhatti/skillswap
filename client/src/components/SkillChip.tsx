import { BadgeCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { SkillLogo } from './SkillLogo'

export type ChipTone = 'teach' | 'learn' | 'neutral' | 'warn' | 'success'

export const chipTones: Record<ChipTone, string> = {
  teach: 'bg-teach-bg text-teach',
  learn: 'bg-learn-bg text-learn',
  neutral: 'bg-secondary text-secondary-foreground',
  warn: 'bg-warn-bg text-warn',
  success: 'bg-success-bg text-success',
}

/** `skill`: show that skill's logo before the text. */
export function SkillChip({
  tone = 'neutral',
  skill,
  verified,
  children,
  className,
}: {
  tone?: ChipTone
  skill?: string
  /** Passed an AI Skill Check: shows a check badge. */
  verified?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', chipTones[tone], className)}>
      {skill && <SkillLogo name={skill} className="mr-0.5" />}
      {children}
      {verified && (
        <span className="ml-0.5 inline-flex items-center text-[#7046D8]" title="Verified by AI Skill Check">
          <BadgeCheck className="size-4" aria-hidden />
          <span className="sr-only">, verified by AI</span>
        </span>
      )}
    </span>
  )
}
