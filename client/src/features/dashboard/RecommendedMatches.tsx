import { Link } from 'react-router-dom'
import { useMatchesQuery } from '@/api/swapsApi'
import { Avatar } from '@/components/Avatar'
import { Card } from '@/components/Card'
import { SkillChip } from '@/components/SkillChip'
import { Skeleton } from '@/components/ui/skeleton'
import { buttonVariants } from '@/components/ui/button'

/** Top mutual matches I haven't started a swap with yet. */
export function RecommendedMatches() {
  const { data, isLoading } = useMatchesQuery()
  const top = (data ?? []).filter((m) => !m.existingSwapId).slice(0, 3)

  return (
    <Card
      title="Recommended matches"
      titleId="recommended-title"
      action={
        <Link to="/discover" className="-my-3 inline-flex min-h-11 items-center text-sm font-semibold text-teach underline-offset-4 outline-none hover:underline focus-visible:underline">
          See all
        </Link>
      }
    >
      {isLoading ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 rounded-lg" />
          ))}
        </div>
      ) : top.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No new matches right now. <Link to="/profile/skills" className="font-semibold text-teach hover:underline">Add more skills</Link> to widen the net.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-border border-t border-border">
          {top.map((m) => (
            <li key={m.user.id} className="flex items-center gap-3 py-3">
              <Avatar name={m.user.name} />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">{m.user.name}</span>
                <span className="truncate text-sm text-muted-foreground">
                  {[m.theyTeach[0] && `Teaches ${m.theyTeach[0].name}`, m.iTeach[0] && `wants ${m.iTeach[0].name}`].filter(Boolean).join(', ')}
                </span>
              </div>
              <SkillChip tone="success" className="hidden tabular-nums sm:inline-flex">{m.score}% fit</SkillChip>
              <Link to={`/people/${m.user.id}`} className={buttonVariants({ variant: 'outline', size: 'sm' })} aria-label={`View ${m.user.name}`}>
                View
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
