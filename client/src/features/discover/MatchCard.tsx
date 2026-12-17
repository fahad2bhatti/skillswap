import { Check } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import type { Match } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { MatchRing } from '@/components/MatchRing'
import { SkillChip } from '@/components/SkillChip'
import { buttonVariants } from '@/components/ui/button'
import { staggerItem } from '@/lib/motion'

const ONE_WAY = 'One-way match'
// "Perfect swap" is only for mutual matches that also score well.
const PERFECT = 70

export function MatchCard({ match }: { match: Match }) {
  const { user, score, mutual, theyTeach, iTeach, reasons, existingSwapId } = match
  const place = [user.university, user.city].filter(Boolean).join(' · ')
  const shownReasons = reasons.filter((r) => !r.startsWith(ONE_WAY)).slice(0, 2)

  return (
    <motion.li variants={staggerItem} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <Avatar name={user.name} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="truncate text-base font-bold">{user.name}</h2>
          {place && <p className="truncate text-sm text-muted-foreground">{place}</p>}
          {!mutual ? (
            <SkillChip tone="warn" className="w-fit">One-way</SkillChip>
          ) : score >= PERFECT ? (
            <SkillChip tone="success" className="w-fit">Perfect swap</SkillChip>
          ) : (
            <SkillChip tone="teach" className="w-fit">Mutual</SkillChip>
          )}
        </div>
        <MatchRing value={score} label="Match" size={60} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {theyTeach.slice(0, 2).map((s) => (
          <SkillChip key={`t${s.id}`} tone="learn">They teach {s.name}</SkillChip>
        ))}
        {iTeach.slice(0, 2).map((s) => (
          <SkillChip key={`i${s.id}`} tone="teach">You teach {s.name}</SkillChip>
        ))}
      </div>

      {shownReasons.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
          {shownReasons.map((r) => (
            <li key={r} className="flex gap-2">
              <Check className="mt-0.5 size-4 flex-none text-primary" aria-hidden />
              {r}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto grid grid-cols-2 gap-2">
        <Link to={`/people/${user.id}`} className={buttonVariants({ variant: 'outline' })} aria-label={`Profile of ${user.name}`}>
          Profile
        </Link>
        {existingSwapId ? (
          <Link to={`/swaps/${existingSwapId}`} className={buttonVariants({ variant: 'outline' })}>
            View swap
          </Link>
        ) : (
          <Link to={`/request/${user.id}`} className={buttonVariants()} aria-label={`Request swap with ${user.name}`}>
            Request swap
          </Link>
        )}
      </div>
    </motion.li>
  )
}
