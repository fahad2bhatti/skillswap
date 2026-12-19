import { HeartButton } from '@/components/HeartButton'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import type { Match } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { ProgressBar } from '@/components/ProgressBar'
import { SkillChip } from '@/components/SkillChip'
import { buttonVariants } from '@/components/ui/button'
import { staggerItem } from '@/lib/motion'

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** One plain sentence on why this person showed up. */
function why(m: Match): string {
  const base =
    m.theyTeach.length && m.iTeach.length
      ? 'each of you wants what the other teaches'
      : m.theyTeach.length
        ? `they teach ${m.theyTeach[0]!.name}, which you want to learn`
        : `they want to learn ${m.iTeach[0]!.name}, which you teach`
  const place = m.reasons.find((r) => r.startsWith('Also at ') || r.startsWith('Also in '))
  const where = place ? (place.startsWith('Also at ') ? `you're both at ${place.slice(8)}` : `you're both in ${place.slice(8)}`) : null
  return `Why: ${base}${where ? `, and ${where}` : ''}.`
}

export function MatchCard({ match }: { match: Match }) {
  const { user, score, mutual, theyTeach, iTeach, existingSwapId } = match
  const place = [user.university, user.city].filter(Boolean).join(' · ')
  const level = theyTeach[0]?.level

  return (
    <motion.li variants={staggerItem} className="lift flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
      <div className="flex items-start gap-3">
        <Avatar name={user.name} className="size-12" />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="truncate text-base font-bold">{user.name}</h2>
          {place && <p className="truncate text-sm text-muted-foreground">{place}</p>}
        </div>
        {mutual ? (
          level && <SkillChip tone="neutral" className="flex-none">{cap(level)}</SkillChip>
        ) : (
          <SkillChip tone="warn" className="flex-none">One-way</SkillChip>
        )}
        <HeartButton personId={user.id} name={user.name} className="-mt-2 -mr-2" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {iTeach[0] && <SkillChip tone="teach" skill={iTeach[0].name}>You can teach {iTeach[0].name}</SkillChip>}
        {theyTeach[0] && <SkillChip tone="learn" skill={theyTeach[0].name} verified={theyTeach[0].verified}>They can teach {theyTeach[0].name}</SkillChip>}
        {theyTeach.length + iTeach.length > 2 && (
          <SkillChip tone="neutral">+{theyTeach.length + iTeach.length - (theyTeach[0] ? 1 : 0) - (iTeach[0] ? 1 : 0)} more</SkillChip>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Skill fit</span>
          <span className="font-bold tabular-nums">{score}%</span>
        </div>
        <ProgressBar value={score} label={`Skill fit with ${user.name}`} />
      </div>

      <p className="text-sm text-muted-foreground">{why(match)}</p>

      <div className="mt-auto grid grid-cols-2 gap-2">
        <Link to={`/people/${user.id}`} className={buttonVariants({ variant: 'outline' })} aria-label={`View profile of ${user.name}`}>
          View profile
        </Link>
        {existingSwapId ? (
          <Link to={`/swaps/${existingSwapId}`} className={buttonVariants({ variant: 'outline' })}>
            View swap
          </Link>
        ) : (
          <Link to={`/request/${user.id}`} className={buttonVariants()} aria-label={`Send swap request to ${user.name}`}>
            Send request
          </Link>
        )}
      </div>
    </motion.li>
  )
}
