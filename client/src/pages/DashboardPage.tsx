import { Link } from 'react-router-dom'
import { useDashboardQuery } from '@/api/dashboardApi'
import { ErrorState } from '@/components/ErrorState'
import { PageSkeleton } from '@/components/PageSkeleton'
import { buttonVariants } from '@/components/ui/button'
import { ActiveSwaps } from '@/features/dashboard/ActiveSwaps'
import { GoalProgress } from '@/features/dashboard/GoalProgress'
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

      {/* Phones read top to bottom: what needs me, the ledger, progress, then the rest. */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="order-2 lg:order-none lg:col-start-1 lg:row-start-1">
          <LedgerCard ledger={data.ledger} stats={data.stats} />
        </div>
        <div className="order-3 lg:order-none lg:col-start-2 lg:row-start-1">
          <GoalProgress data={data} />
        </div>
        <div className="order-5 lg:order-none lg:col-start-1 lg:row-start-2">
          <WeeklyChart weeks={data.weekly} />
        </div>
        <div className="order-1 empty:hidden lg:order-none lg:col-start-2 lg:row-start-2">
          <NeedsYou data={data} />
        </div>
        <div className="order-6 lg:order-none lg:col-start-1 lg:row-start-3">
          <RecommendedMatches />
        </div>
        <div className="order-4 lg:order-none lg:col-start-2 lg:row-start-3">
          <ActiveSwaps swaps={data.activeSwaps} />
        </div>
      </div>
    </div>
  )
}
