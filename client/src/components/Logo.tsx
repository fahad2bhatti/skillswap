import { ArrowLeftRight } from 'lucide-react'

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-lg font-bold">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <ArrowLeftRight className="size-[18px]" aria-hidden />
      </span>
      SkillSwap
    </span>
  )
}
