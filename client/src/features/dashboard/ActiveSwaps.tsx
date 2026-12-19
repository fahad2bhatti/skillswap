import { CountUp } from '@/components/CountUp'
import { Link } from 'react-router-dom'
import type { Dashboard } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { Card } from '@/components/Card'
import { ProgressBar } from '@/components/ProgressBar'
import { SkillChip } from '@/components/SkillChip'
import { SkillLogo } from '@/components/SkillLogo'
import { buttonVariants } from '@/components/ui/button'
import { firstName } from '@/lib/format'

type Swap = Dashboard['activeSwaps'][number]

/** "Flutter for React": what they teach me, for what I teach them. */
export function ActiveSwaps({ swaps }: { swaps: Swap[] }) {
  return (
    <Card title="Active exchanges" titleId="active-title">
      {swaps.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">No exchanges yet. Find someone who teaches what you want and wants what you know.</p>
          <Link to="/discover" className={buttonVariants()}>
            Find a partner
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-border border-t border-border">
          {swaps.map((s) => {
            const name = s.partner?.name ?? 'Former member'
            return (
              <li key={s.id}>
                <Link to={`/swaps/${s.id}`} className="flex flex-col gap-2 py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <div className="flex items-center gap-3">
                    <Avatar name={name} className="size-9" />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-semibold">{name}</span>
                      <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
                        <SkillLogo name={s.theyTeach.name} />
                        <span className="truncate">
                          {s.theyTeach.name} for {s.iTeach.name}
                        </span>
                      </span>
                    </div>
                    {s.status === 'accepted' ? (
                      <SkillChip tone={s.iSigned ? 'neutral' : 'warn'}>{s.iSigned ? `Waiting for ${firstName(name)}` : 'Sign the contract'}</SkillChip>
                    ) : (
                      <span className="text-sm font-semibold tabular-nums"><CountUp value={s.progress.percent} suffix="%" /></span>
                    )}
                  </div>
                  {s.status === 'active' && <ProgressBar value={s.progress.percent} label={`Progress with ${name}`} />}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
