import { format } from 'date-fns'
import { Star } from 'lucide-react'
import type { PublicUser } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { MatchRing } from '@/components/MatchRing'

/** Name, place, bio and real stats (no invented numbers). */
export function ProfileHeader({ user }: { user: PublicUser }) {
  const place = [user.university, user.city].filter(Boolean).join(' · ')
  const { stats } = user
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-4">
        <Avatar name={user.name} className="size-16 text-lg" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 className="text-2xl leading-tight font-bold">{user.name}</h1>
          {place && <p className="text-muted-foreground">{place}</p>}
          <p className="text-sm text-muted-foreground">Member since {format(new Date(user.memberSince), 'MMM yyyy')}</p>
        </div>
      </div>
      {user.bio && <p>{user.bio}</p>}
      <dl className="grid grid-cols-3 divide-x divide-border rounded-[10px] border border-border text-center">
        <div className="flex flex-col-reverse items-center gap-1 p-3">
          <dt className="text-xs text-muted-foreground">Trust score</dt>
          <dd>
            <MatchRing value={stats.trustScore} label="Trust score" size={48} />
          </dd>
        </div>
        <div className="flex flex-col-reverse justify-center gap-0.5 p-3">
          <dt className="text-xs text-muted-foreground">Swaps done</dt>
          <dd className="text-xl font-bold tabular-nums">{stats.completed}</dd>
        </div>
        <div className="flex flex-col-reverse justify-center gap-0.5 p-3">
          <dt className="text-xs text-muted-foreground">
            {stats.reviewCount === 1 ? '1 review' : `${stats.reviewCount} reviews`}
          </dt>
          {stats.avgRating === null ? (
            <dd className="text-sm font-semibold text-muted-foreground">No rating</dd>
          ) : (
            <dd className="flex items-center justify-center gap-1 text-xl font-bold tabular-nums">
              {stats.avgRating.toFixed(1)}
              <Star className="size-4 fill-warn text-warn" aria-label="stars" />
            </dd>
          )}
        </div>
      </dl>
    </section>
  )
}
