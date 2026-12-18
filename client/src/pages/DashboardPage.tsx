import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { useDashboardQuery } from '@/api/dashboardApi'
import { ErrorState } from '@/components/ErrorState'
import { PageSkeleton } from '@/components/PageSkeleton'
import { buttonVariants } from '@/components/ui/button'
import { ActiveSwaps } from '@/features/dashboard/ActiveSwaps'
import { GoalProgress } from '@/features/dashboard/GoalProgress'
import { LearnWhileYouWait } from '@/features/dashboard/LearnWhileYouWait'
import { CircleBanner } from '@/features/circles/CircleBanner'
import { LedgerCard } from '@/features/dashboard/LedgerCard'
import { NeedsYou } from '@/features/dashboard/NeedsYou'
import { RecommendedMatches } from '@/features/dashboard/RecommendedMatches'
import { WeeklyChart } from '@/features/dashboard/WeeklyChart'
import { firstName, plural } from '@/lib/format'

function subtitle(active: number, requests: number) {
  const parts = [active === 0 ? 'No active exchanges yet' : `${plural(active, 'active exchange')}`]
  if (requests > 0) parts.push(`${plural(requests, 'request')} waiting for you`)
  return `${parts.join(' and ')}.`
}

/** Cards rise in one after another (40 ms apart) when the dashboard opens. */
const rise = (i: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.32, ease: 'easeOut' as const, delay: 0.04 * i },
})

export function DashboardPage() {
  const { data, isLoading, isError, error, refetch } = useDashboardQuery(undefined, { refetchOnMountOrArgChange: true })

  if (isLoading) return <PageSkeleton />
  if (isError || !data) return <ErrorState error={error} onRetry={refetch} />

  const active = data.activeSwaps.filter((s) => s.status === 'active').length

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-2xl leading-tight font-bold lg:text-[32px]">Welcome back, {firstName(data.user.name)}</h1>
          <p className="text-muted-foreground lg:text-[17px]">{subtitle(active, data.incomingRequests)}</p>
        </div>
        <Link to="/discover" className={buttonVariants({ size: 'lg', className: 'hidden w-auto flex-none sm:inline-flex' })}>
          Find a match
        </Link>
      </header>

      <motion.div {...rise(0)} className="grid grid-cols-1 gap-4 xl:grid-cols-2 xl:[&>:only-child]:col-span-2">
        <CircleBanner />
        <LearnWhileYouWait data={data} />
      </motion.div>

      {/* Phones read top to bottom: what needs me, the ledger, progress, then the rest. */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <motion.div {...rise(0)} className="order-2 lg:order-none lg:col-start-1 lg:row-start-1">
          <LedgerCard ledger={data.ledger} stats={data.stats} />
        </motion.div>
        <motion.div {...rise(1)} className="order-3 lg:order-none lg:col-start-2 lg:row-start-1">
          <GoalProgress data={data} />
        </motion.div>
        <motion.div {...rise(2)} className="order-5 lg:order-none lg:col-start-1 lg:row-start-2">
          <WeeklyChart weeks={data.weekly} />
        </motion.div>
        <motion.div {...rise(3)} className="order-1 empty:hidden lg:order-none lg:col-start-2 lg:row-start-2">
          <NeedsYou data={data} />
        </motion.div>
        <motion.div {...rise(4)} className="order-6 lg:order-none lg:col-start-1 lg:row-start-3">
          <RecommendedMatches />
        </motion.div>
        <motion.div {...rise(5)} className="order-4 lg:order-none lg:col-start-2 lg:row-start-3">
          <ActiveSwaps swaps={data.activeSwaps} />
        </motion.div>
      </div>
    </div>
  )
}
