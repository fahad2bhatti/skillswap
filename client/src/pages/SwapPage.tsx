import { Award, CircleSlash, Hourglass, Star } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useSwapQuery } from '@/api/swapsApi'
import type { SwapDetail } from '@/api/types'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { PageSkeleton } from '@/components/PageSkeleton'
import { Stars } from '@/components/Stars'
import { Button, buttonVariants } from '@/components/ui/button'
import { ContractCard } from '@/features/swaps/ContractCard'
import { PlanList } from '@/features/swaps/PlanList'
import { SessionsPanel } from '@/features/swaps/SessionsPanel'
import { StatusChip } from '@/features/swaps/StatusChip'
import { useSwapAction } from '@/features/swaps/useSwapAction'
import { waitingOnBot } from '@/features/swaps/waiting'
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
          <Button onClick={() => act(swap.id, 'accept', 'Accepted. Read the plan and sign it.')} disabled={busy}>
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

function CompletedCard({ swap }: { swap: SwapDetail }) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4" aria-labelledby="done-title">
      <div className="flex items-center gap-2">
        <Award className="size-5 text-success" aria-hidden />
        <h2 id="done-title" className="text-base font-bold">
          Swap complete
        </h2>
      </div>
      <p className="text-muted-foreground">
        Both of you taught all {swap.sessionsEach} sessions{swap.completedAt && `, finished ${ago(swap.completedAt)}`}.
      </p>
      {swap.myReview && (
        <div className="flex flex-col gap-1 rounded-[10px] bg-muted p-3">
          <span className="flex items-center gap-2 text-sm font-semibold">
            Your review <Stars rating={swap.myReview.rating} />
          </span>
          {swap.myReview.comment && <p className="text-sm">{swap.myReview.comment}</p>}
        </div>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Link to={`/certificate/${swap.id}`} className={buttonVariants()}>
          <Award className="size-5" aria-hidden />
          View certificate
        </Link>
        {!swap.myReview && (
          <Link to={`/swaps/${swap.id}/review`} className={buttonVariants({ variant: 'outline' })}>
            <Star className="size-5" aria-hidden />
            Leave a review
          </Link>
        )}
      </div>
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

  if (isLoading) return <PageSkeleton />
  if (isError || !swap) return <ErrorState error={error} onRetry={refetch} />

  const name = swap.partner?.name ?? 'Former member'
  const first = firstName(name)
  const confirmedBy = (mine: boolean) => swap.sessions.filter((s) => s.iTaught === mine && s.status === 'confirmed').length

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={name}
        back="/swaps"
        subtitle={
          <>
            You teach {swap.iTeach.name} · {first} teaches {swap.theyTeach.name}
            {swap.partner && (
              <>
                {' · '}
                <Link to={`/people/${swap.partner.id}`} className="font-semibold text-teach underline-offset-4 hover:underline focus-visible:underline">
                  Profile
                </Link>
              </>
            )}
          </>
        }
        action={
          <div className="pt-2">
            <StatusChip status={swap.status} />
          </div>
        }
      />

      {swap.status === 'pending' && <PendingCard swap={swap} />}
      {swap.status === 'accepted' && <ContractCard swap={swap} />}

      {(swap.status === 'active' || swap.status === 'completed') && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            {swap.status === 'completed' && <CompletedCard swap={swap} />}
            <SessionsPanel swap={swap} />
          </div>
          {swap.plan && (
            <section aria-labelledby="plan-title" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
              <h2 id="plan-title" className="text-base font-bold">
                Signed plan
              </h2>
              <PlanList title={`You teach ${swap.iTeach.name}`} steps={swap.plan.iTeach} done={confirmedBy(true)} tone="teach" />
              <PlanList title={`${first} teaches ${swap.theyTeach.name}`} steps={swap.plan.theyTeach} done={confirmedBy(false)} tone="learn" />
            </section>
          )}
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
