import { SearchX, UsersRound } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMeQuery } from '@/api/authApi'
import { useMatchesQuery } from '@/api/swapsApi'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { Button, buttonVariants } from '@/components/ui/button'
import { MatchCard } from '@/features/discover/MatchCard'
import { staggerList } from '@/lib/motion'
import { cn } from '@/lib/utils'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'mutual', label: 'Mutual' },
  { id: 'uni', label: 'Same university' },
] as const
type Filter = (typeof FILTERS)[number]['id']

export function DiscoverPage() {
  const { data: me } = useMeQuery()
  const { data: matches, isLoading, isError, error, refetch } = useMatchesQuery(undefined, { refetchOnMountOrArgChange: 30 })
  const [filter, setFilter] = useState<Filter>('all')

  const shown = (matches ?? []).filter((m) =>
    filter === 'mutual' ? m.mutual : filter === 'uni' ? Boolean(me?.university) && m.user.university === me?.university : true,
  )

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Discover" subtitle="People whose skills fit yours. Mutual matches come first." />

      <div role="group" aria-label="Filter matches" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              'min-h-11 rounded-full px-4 text-sm font-semibold outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring',
              filter === f.id ? 'bg-accent text-teach' : 'bg-secondary text-secondary-foreground hover:bg-[#DDE3EC]',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2" aria-busy="true" aria-label="Loading matches">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-60 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : matches?.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="No matches yet"
          text="Nobody teaches what you want or wants what you teach right now. Add more skills to widen the net."
          action={
            <Link to="/profile/skills" className={buttonVariants()}>
              Edit my skills
            </Link>
          }
        />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={filter === 'uni' && !me?.university ? 'Add your university first' : 'Nobody fits this filter'}
          text={
            filter === 'uni' && !me?.university
              ? 'Your profile has no university, so we cannot match on it.'
              : `${matches?.length} people match you overall.`
          }
          action={
            <Button variant="outline" onClick={() => setFilter('all')}>
              Show all matches
            </Button>
          }
        />
      ) : (
        <motion.ul key={filter} variants={staggerList} initial="hidden" animate="show" className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {shown.map((m) => (
            <MatchCard key={m.user.id} match={m} />
          ))}
        </motion.ul>
      )}
    </div>
  )
}
