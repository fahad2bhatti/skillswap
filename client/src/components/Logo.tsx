import { cn } from '@/lib/utils'

type Props = { variant?: 'full' | 'mark'; className?: string }

/** The SkillSwap logo from the design (public/skillswap-logo.png, public/skillswap-mark.png). */
export function Logo({ variant = 'full', className }: Props) {
  if (variant === 'mark') {
    return <img src="/skillswap-mark.png" alt="SkillSwap" width={36} height={36} className={cn('size-9', className)} />
  }
  return <img src="/skillswap-logo.png" alt="SkillSwap" width={153} height={40} className={cn('h-10 w-auto', className)} />
}
