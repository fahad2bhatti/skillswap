import { ArrowLeftRight, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Dashboard } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { EmptyState } from '@/components/EmptyState'
import { ProgressBar } from '@/components/ProgressBar'
import { SkillChip } from '@/components/SkillChip'
import { buttonVariants } from '@/components/ui/button'
import { firstName } from '@/lib/format'

type Swap = Dashboard['activeSwaps'][number]

function statusChip(s: Swap) {
  if (s.status === 'active') return <SkillChip tone="success">In progress</SkillChip>
  if (!s.iSigned) return <SkillChip tone="warn">Sign the contract</SkillChip>
  return <SkillChip tone="neutral">Waiting for {firstName(s.partner?.name ?? 'partner')}</SkillChip>
}

export function ActiveSwaps({ swaps }: { swaps: Swap[] }) {
  return (
    <section aria-labelledby="active-title" className="flex flex-col gap-3">
      <h2 id="active-title" className="text-base font-bold">
        Active swaps
      </h2>
      {swaps.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="No active swaps yet"
          text="Find someone who teaches what you want to learn and wants what you know."
          action={
            <Link to="/discover" className={buttonVariants()}>
              Find a partner
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {swaps.map((s) => {
            const name = s.partner?.name ?? 'Former member'
            return (
              <li key={s.id}>
                <Link
                  to={`/swaps/${s.id}`}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 outline-none transition-colors duration-150 hover:border-input focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={name} />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-semibold">{name}</span>
                      <span className="truncate text-sm text-muted-foreground">
                        You teach {s.iTeach.name} · they teach {s.theyTeach.name}
                      </span>
                    </div>
                    <ChevronRight className="size-5 flex-none text-muted-foreground" aria-hidden />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    {statusChip(s)}
                    <span className="text-sm font-semibold tabular-nums">{s.progress.percent}%</span>
                  </div>
                  <ProgressBar value={s.progress.percent} label={`Progress with ${name}`} />
                  <p className="text-sm text-muted-foreground tabular-nums">
                    You gave {s.progress.iGave}/{s.progress.sessionsEach} · they gave {s.progress.theyGave}/{s.progress.sessionsEach}
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
