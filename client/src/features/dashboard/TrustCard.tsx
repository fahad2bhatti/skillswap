import { Star } from 'lucide-react'
import type { UserStats } from '@/api/types'
import { MatchRing } from '@/components/MatchRing'
import { plural } from '@/lib/format'

export function TrustCard({ stats }: { stats: UserStats }) {
  return (
    <section aria-labelledby="trust-title" className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
      <MatchRing value={stats.trustScore} label="Trust score" size={80} />
      <div className="flex flex-col gap-1">
        <h2 id="trust-title" className="text-base font-bold">
          Trust score
        </h2>
        <p className="text-sm text-muted-foreground">
          {stats.started === 0
            ? 'Everyone starts at 50%. Finish swaps to raise it.'
            : `${stats.completed} of ${plural(stats.started, 'swap')} completed`}
        </p>
        <p className="flex flex-wrap items-center gap-x-3 text-sm">
          <span>
            Reputation <strong className="tabular-nums">{stats.reputation}</strong>
          </span>
          {stats.avgRating !== null && (
            <span className="flex items-center gap-1">
              <Star className="size-4 fill-warn text-warn" aria-hidden />
              <span>
                {stats.avgRating.toFixed(1)} <span className="text-muted-foreground">({plural(stats.reviewCount, 'review')})</span>
              </span>
            </span>
          )}
        </p>
      </div>
    </section>
  )
}
