import { Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useDashboardQuery } from '@/api/dashboardApi'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { PageSkeleton } from '@/components/PageSkeleton'
import { buttonVariants } from '@/components/ui/button'
import { ActiveSwaps } from '@/features/dashboard/ActiveSwaps'
import { Alerts, alertsFor } from '@/features/dashboard/Alerts'
import { LedgerCard } from '@/features/dashboard/LedgerCard'
import { TrustCard } from '@/features/dashboard/TrustCard'
import { plural } from '@/lib/format'

export function DashboardPage() {
  const { data, isLoading, isError, error, refetch } = useDashboardQuery(undefined, { refetchOnMountOrArgChange: true })

  if (isLoading) return <PageSkeleton />
  if (isError || !data) return <ErrorState error={error} onRetry={refetch} />

  const running = data.activeSwaps.length
  const hasAlerts = alertsFor(data).length > 0
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Home"
        subtitle={`${running === 0 ? 'No active swaps yet' : plural(running, 'active swap')}${data.incomingRequests > 0 ? `, ${plural(data.incomingRequests, 'request')} waiting` : ''}.`}
        action={
          <Link to="/discover" className={buttonVariants({ className: 'hidden lg:inline-flex' })}>
            <Search className="size-5" aria-hidden />
            Find a match
          </Link>
        }
      />

      {/* DOM order = mobile order (ledger, needs you, swaps, trust); desktop puts the last two in a side column. */}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="lg:col-start-1 lg:row-start-1">
          <LedgerCard ledger={data.ledger} />
        </div>
        {hasAlerts && (
          <div className="lg:col-start-2 lg:row-start-1">
            <Alerts data={data} />
          </div>
        )}
        <div className="lg:col-start-1 lg:row-start-2">
          <ActiveSwaps swaps={data.activeSwaps} />
        </div>
        <div className={hasAlerts ? 'lg:col-start-2 lg:row-start-2' : 'lg:col-start-2 lg:row-start-1'}>
          <TrustCard stats={data.stats} />
        </div>
      </div>
    </div>
  )
}
