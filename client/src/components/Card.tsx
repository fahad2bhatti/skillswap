import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Props = { title?: ReactNode; titleId?: string; action?: ReactNode; className?: string; children: ReactNode }

/** White card with a 1px border, as in the design. Title row is optional. */
export function Card({ title, titleId, action, className, children }: Props) {
  return (
    <section aria-labelledby={title ? titleId : undefined} className={cn('spot flex flex-col gap-4 rounded-xl border border-border bg-card p-5', className)}>
      {title && (
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-[17px] font-bold">
            {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
