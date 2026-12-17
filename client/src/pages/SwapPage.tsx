import { CircleSlash, Hourglass, Video } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useSwapQuery } from '@/api/swapsApi'
import type { SwapDetail } from '@/api/types'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { PageSkeleton } from '@/components/PageSkeleton'
import { Button, buttonVariants } from '@/components/ui/button'
import { ContractCard } from '@/features/swaps/ContractCard'
import { burst, GOLD } from '@/lib/sparks'
import { useSwapAction } from '@/features/swaps/useSwapAction'
import { waitingOnBot } from '@/features/swaps/waiting'
import { NextStepCard, OverallProgress, PlanChecklist, SessionTimeline, WorkspaceHeader } from '@/features/swaps/Workspace'
import { ago, firstName } from '@/lib/format'

function PendingCard({ swap }: { swap: SwapDetail }) {
  const navigate = useNavigate()
  const { act, busy, pendingAction } = useSwapAction()
  const [dialog, setDialog] = useState(false)
  const first = firstName(swap.partner?.name ?? 'Your partner')
  const incoming = swap.direction === 'incoming'

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4" aria-labelledby="pending-title">
      <div className="flex items-center gap-2">
        <Hourglass className="size-5 text-warn" aria-hidden />
        <h2 id="pending-title" className="text-base font-bold">
          {incoming ? `${first} wants to swap with you` : `Waiting for ${first} to answer`}
        </h2>
      </div>
      {swap.message && <p className="rounded-[10px] bg-muted p-3">“{swap.message}”</p>}
      <p className="text-sm text-muted-foreground">
        {incoming
          ? `Accepting writes a ${swap.sessionsEach}-session plan for each of you. Nothing starts until you both sign it.`
          : swap.partner?.isBot
            ? `${first} is a demo partner and answers within a few seconds.`
            : `You sent this ${ago(swap.createdAt)}. You can cancel until ${first} accepts.`}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {incoming ? (
          <Button onClick={(e) => act(swap.id, 'accept', 'Accepted. Read the plan and sign it.', e.currentTarget)} disabled={busy}>
            {pendingAction === 'accept' ? 'Writing the plan…' : 'Accept'}
          </Button>
        ) : (
          <span />
        )}
        <Button variant="destructive" onClick={() => setDialog(true)} disabled={busy}>
          {incoming ? 'Decline' : 'Cancel request'}
        </Button>
      </div>
      <ConfirmDialog
        open={dialog}
        title={incoming ? `Decline ${first}'s request?` : `Cancel your request to ${first}?`}
        text={incoming ? `${first} will see it as declined.` : 'The request will be withdrawn.'}
        confirmLabel={incoming ? 'Decline' : 'Cancel request'}
        busy={busy}
        onConfirm={async () => {
          if (await act(swap.id, incoming ? 'decline' : 'cancel', incoming ? 'Request declined.' : 'Request cancelled.')) {
            setDialog(false)
            navigate('/swaps', { replace: true })
          }
        }}
        onClose={() => setDialog(false)}
      />
    </section>
  )
}

export function SwapPage() {
  const { id = '' } = useParams()
  const [poll, setPoll] = useState(0)
  const { data: swap, isLoading, isError, error, refetch } = useSwapQuery(id, { pollingInterval: poll, refetchOnMountOrArgChange: true })

  // Poll every 3 s only while a demo partner still has to act; stop as soon as nothing waits on them.
  const shouldPoll = swap ? waitingOnBot(swap) : false
  if ((shouldPoll ? 3000 : 0) !== poll) setPoll(shouldPoll ? 3000 : 0)

  // Celebrate the moment a swap turns active or completed while this page is open.
  const lastStatus = useRef(swap?.status)
  useEffect(() => {
    const before = lastStatus.current
    lastStatus.current = swap?.status
    if (!before || !swap || before === swap.status) return
    const cx = window.innerWidth / 2
    if (swap.status === 'completed') {
      burst(cx - 160, window.innerHeight * 0.45, { count: 90, colors: GOLD, power: 12 })
      burst(cx + 160, window.innerHeight * 0.45, { count: 90, power: 12 })
    } else if (swap.status === 'active') {
      burst(cx, window.innerHeight * 0.35, { count: 70, power: 11 })
    }
  }, [swap])

  if (isLoading) return <PageSkeleton />
  if (isError || !swap) return <ErrorState error={error} onRetry={refetch} />

  const name = swap.partner?.name ?? 'Former member'
  const confirmedBy = (mine: boolean) => swap.sessions.filter((s) => s.iTaught === mine && s.status === 'confirmed').length
  const running = swap.status === 'active' || swap.status === 'completed'

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={running ? 'Exchange workspace' : swap.status === 'accepted' ? 'Swap contract' : 'Swap request'}
        back="/swaps"
        subtitle={running ? 'Both sides teach and both sides learn.' : `With ${name}`}
        action={
          swap.status === 'active' && swap.meetUrl ? (
            <a href={swap.meetUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'outline', className: 'hidden sm:inline-flex' })}>
              <Video className="size-5" aria-hidden />
              Open meeting link
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : undefined
        }
      />

      <WorkspaceHeader swap={swap} />

      {swap.status === 'pending' && <PendingCard swap={swap} />}
      {swap.status === 'accepted' && <ContractCard swap={swap} />}

      {running && (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(300px,0.9fr)]">
          <div className="flex flex-col gap-5 lg:order-last">
            <OverallProgress swap={swap} />
            {swap.status === 'active' && swap.meetUrl && (
              <a href={swap.meetUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'outline', className: 'sm:hidden' })}>
                <Video className="size-5" aria-hidden />
                Open meeting link
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
            <NextStepCard swap={swap} />
          </div>
          <div className="flex min-w-0 flex-col gap-5">
            {swap.plan && (
              <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                <PlanChecklist who="You" skill={swap.iTeach.name} steps={swap.plan.iTeach} done={confirmedBy(true)} />
                <PlanChecklist who={name} skill={swap.theyTeach.name} steps={swap.plan.theyTeach} done={confirmedBy(false)} />
              </div>
            )}
            <SessionTimeline swap={swap} />
          </div>
        </div>
      )}

      {(swap.status === 'declined' || swap.status === 'cancelled') && (
        <EmptyState
          icon={CircleSlash}
          title={swap.status === 'declined' ? 'This request was declined' : 'This swap was cancelled'}
          text="Nothing was taught, so the ledger is unchanged."
          action={
            <Link to="/discover" className={buttonVariants()}>
              Find another partner
            </Link>
          }
        />
      )}
    </div>
  )
}
