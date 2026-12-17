import { Check } from 'lucide-react'
import type { PlanStep } from '@/api/types'
import { cn } from '@/lib/utils'

type Props = { title: string; steps: PlanStep[]; done?: number; tone: 'teach' | 'learn' }

/** One side of the swap plan; the first `done` steps are ticked. */
export function PlanList({ title, steps, done = 0, tone }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className={cn('font-bold', tone === 'teach' ? 'text-teach' : 'text-learn')}>{title}</h3>
      <ol className="flex flex-col gap-2">
        {steps.map((step, i) => {
          const isDone = i < done
          return (
            <li key={i} className="flex gap-2.5">
              <span
                className={cn(
                  'mt-0.5 flex size-6 flex-none items-center justify-center rounded-full text-xs font-bold',
                  isDone ? 'bg-success text-white' : tone === 'teach' ? 'bg-teach-bg text-teach' : 'bg-learn-bg text-learn',
                )}
              >
                {isDone ? <Check className="size-3.5" aria-label="done" /> : i + 1}
              </span>
              <span className="flex flex-col">
                <span className="font-semibold">{step.title}</span>
                <span className="text-sm text-muted-foreground">{step.goal}</span>
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
