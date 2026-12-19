import { ArrowLeftRight, Inbox, Send, Trophy } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSwapsQuery } from '@/api/swapsApi'
import type { SwapListItem } from '@/api/types'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { MyCircles } from '@/features/circles/CircleSection'
import { SwapCard } from '@/features/swaps/SwapCard'
import { cn } from '@/lib/utils'

type Tab = 'incoming' | 'outgoing' | 'active' | 'completed'

const TABS: { id: Tab; label: string; icon: LucideIcon; empty: string; filter: (s: SwapListItem) => boolean }[] = [
  { id: 'incoming', label: 'Incoming', icon: Inbox, empty: 'Nobody has sent you a request yet.', filter: (s) => s.status === 'pending' && s.direction === 'incoming' },
  { id: 'outgoing', label: 'Outgoing', icon: Send, empty: 'You have no requests waiting for an answer.', filter: (s) => s.status === 'pending' && s.direction === 'outgoing' },
  { id: 'active', label: 'Active', icon: ArrowLeftRight, empty: 'No swaps in progress. Accept a request or send one.', filter: (s) => s.status === 'accepted' || s.status === 'active' },
  { id: 'completed', label: 'Past', icon: Trophy, empty: 'Finished, declined and cancelled swaps show up here.', filter: (s) => ['completed', 'declined', 'cancelled'].includes(s.status) },
]

export function SwapsPage() {
  const { data, isLoading, isError, error, refetch } = useSwapsQuery(undefined, { refetchOnMountOrArgChange: true })
  const [params, setParams] = useSearchParams()
  const counts = Object.fromEntries(TABS.map((t) => [t.id, (data ?? []).filter(t.filter).length])) as Record<Tab, number>
  const reduce = useReducedMotion()
  const fromUrl = params.get('tab') as Tab | null
  const tab: Tab = fromUrl && TABS.some((t) => t.id === fromUrl) ? fromUrl : counts.incoming > 0 ? 'incoming' : 'active'
  const current = TABS.find((t) => t.id === tab)!
  const list = (data ?? []).filter(current.filter)

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Swaps" subtitle="Requests, contracts and swaps in progress." />

      <MyCircles />

      <div role="tablist" aria-label="Swap lists" className="flex gap-1.5 overflow-x-auto pb-1 sm:gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="swap-panel"
            onClick={() => setParams({ tab: t.id }, { replace: true })}
            className={cn(
              'relative isolate flex min-h-11 flex-none items-center gap-1 rounded-full px-3 text-sm font-semibold sm:px-4 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring',
              tab === t.id ? 'text-teach' : 'bg-secondary text-secondary-foreground hover:bg-[#DDE3EC]',
            )}
          >
            {/* The highlight slides from tab to tab. */}
            {tab === t.id && (
              <motion.span
                layoutId="swap-tab-pill"
                className="absolute inset-0 -z-10 rounded-full bg-accent ring-1 ring-primary/20"
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            {t.label}
            {data && counts[t.id] > 0 && <span className="tabular-nums">{counts[t.id]}</span>}
          </button>
        ))}
      </div>

      <div id="swap-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2" aria-busy="true" aria-label="Loading swaps">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-52 rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={current.icon}
            title={`No ${current.label.toLowerCase()} swaps`}
            text={current.empty}
            action={
              <Link to="/discover" className={buttonVariants()}>
                Find a partner
              </Link>
            }
          />
        ) : (
          <ul className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
            <AnimatePresence initial={false}>
              {list.map((s) => (
                <SwapCard key={s.id} swap={s} />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </div>
  )
}
