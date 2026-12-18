import { format } from 'date-fns'
import { ArrowLeftRight, Award, Check, Clock, PlayCircle, Star } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useMeQuery } from '@/api/authApi'
import { errorMessage } from '@/api/baseApi'
import { useConfirmSessionMutation } from '@/api/swapsApi'
import type { PlanStep, SessionView, SwapDetail } from '@/api/types'
import { AnimatedCheck } from '@/components/AnimatedCheck'
import { Avatar } from '@/components/Avatar'
import { Card } from '@/components/Card'
import { MatchRing } from '@/components/MatchRing'
import { SkillChip } from '@/components/SkillChip'
import { Stars } from '@/components/Stars'
import { Button, buttonVariants } from '@/components/ui/button'
import { ago, firstName, sessions as nSessions } from '@/lib/format'
import { burst } from '@/lib/sparks'
import { cn } from '@/lib/utils'
import { SkillLogo } from '@/components/SkillLogo'
import { LogSessionForm } from './LogSessionForm'
import { StatusChip } from './StatusChip'

const partnerName = (s: SwapDetail) => s.partner?.name ?? 'Former member'

/** "You ⇄ Sara · Flutter for React · started 3 Dec" with the status. */
export function WorkspaceHeader({ swap }: { swap: SwapDetail }) {
  const { data: me } = useMeQuery()
  const name = partnerName(swap)
  return (
    <section className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-3" aria-hidden>
        <Avatar name={me?.name ?? 'You'} className="size-12" />
        <ArrowLeftRight className="size-6 text-primary" />
        <Avatar name={name} className="size-12" />
      </div>
      <div className="order-3 flex min-w-0 basis-full flex-col sm:order-none sm:basis-0 sm:flex-1">
        <p className="font-bold">
          You and{' '}
          {swap.partner ? (
            <Link to={`/people/${swap.partner.id}`} className="text-foreground underline-offset-4 hover:underline focus-visible:underline">
              {name}
            </Link>
          ) : (
            name
          )}
        </p>
        <p className="text-sm text-muted-foreground">
          {swap.theyTeach.name} for {swap.iTeach.name} · {swap.sessionsEach} sessions each · started {format(new Date(swap.createdAt), 'd MMM')}
        </p>
      </div>
      <div className="order-2 ml-auto sm:order-none">
        <StatusChip status={swap.status} />
      </div>
    </section>
  )
}

/** One side of the plan as a checklist; steps tick as sessions get confirmed. */
export function PlanChecklist({ who, skill, steps, done }: { who: string; skill: string; steps: PlanStep[]; done: number }) {
  const { data: me } = useMeQuery()
  return (
    <Card>
      <div className="flex items-center gap-3">
        <Avatar name={who === 'You' ? (me?.name ?? 'You') : who} className="size-11" />
        <div className="flex min-w-0 flex-col">
          <h2 className="text-base font-bold">{who === 'You' ? 'You teach' : `${firstName(who)} teaches`}</h2>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <SkillLogo name={skill} className="size-4" />
            {skill} · {done} of {steps.length} done
          </p>
        </div>
      </div>
      <ol className="flex flex-col gap-2.5">
        {steps.map((step, i) => {
          const isDone = i < done
          return (
            <li key={i} className="flex gap-3">
              <span
                className={cn(
                  'mt-0.5 flex size-5 flex-none items-center justify-center rounded-[5px] border-2',
                  isDone ? 'border-primary bg-primary text-white' : 'border-input bg-card',
                )}
              >
                {isDone && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className={cn('font-medium', isDone && 'text-muted-foreground')}>
                  {step.title}
                  <span className="sr-only">{isDone ? ' (done)' : ' (not done yet)'}</span>
                </span>
                <span className="text-sm text-muted-foreground">{step.goal}</span>
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${skill} ${step.title}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 flex w-fit items-center gap-1 text-sm font-semibold text-teach underline-offset-4 hover:underline focus-visible:underline"
                >
                  <PlayCircle className="size-4" aria-hidden />
                  Videos
                  <span className="sr-only">for {step.title} (opens YouTube in a new tab)</span>
                </a>
              </span>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

export function OverallProgress({ swap }: { swap: SwapDetail }) {
  const total = swap.sessionsEach * 2
  const done = swap.progress.iGave + swap.progress.theyGave
  return (
    <Card className="items-center text-center">
      <h2 className="text-[17px] font-bold">Overall progress</h2>
      <MatchRing value={swap.progress.percent} label="Overall progress" size={140} />
      <p className="text-muted-foreground">
        {done} of {nSessions(total)} complete
      </p>
    </Card>
  )
}

function dateOf(s: SessionView) {
  const iso = s.scheduledAt ?? s.confirmedAt
  return iso ? format(new Date(iso), 'MMM d') : 'Logged'
}

/** Every session, newest first, with Confirm on the ones I learned in. */
export function SessionTimeline({ swap }: { swap: SwapDetail }) {
  const [confirmSession, { isLoading, originalArgs }] = useConfirmSessionMutation()
  const [justConfirmed, setJustConfirmed] = useState<string | null>(null)
  const first = firstName(partnerName(swap))

  const confirm = async (sessionId: string, from: Element) => {
    const r = from.getBoundingClientRect()
    try {
      await confirmSession({ sessionId, swapId: swap.id }).unwrap()
      setJustConfirmed(sessionId)
      burst(r.left + r.width / 2, r.top + r.height / 2, { count: 36 })
      toast.success('Session confirmed. It now counts on the ledger.')
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <Card title="Sessions and notes" titleId="sessions-title">
      {swap.sessions.length === 0 ? (
        <p className="text-sm text-muted-foreground">No sessions yet. Meet on the call, then log what you taught.</p>
      ) : (
        <ol className="flex flex-col divide-y divide-border border-t border-border">
          {[...swap.sessions].reverse().map((s) => (
            <li key={s.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-4">
                <span className="flex h-9 w-16 flex-none items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground tabular-nums">
                  {dateOf(s)}
                </span>
                <div className="flex min-w-0 flex-col">
                  <span className="font-semibold">
                    Session {s.number}: {s.topic}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {s.iTaught ? `You taught ${swap.iTeach.name}` : `${first} taught ${swap.theyTeach.name}`}
                    {s.status === 'confirmed' && s.confirmedAt && ` · confirmed ${ago(s.confirmedAt)}`}
                  </span>
                  {s.notes && <p className="mt-1 text-sm whitespace-pre-line">{s.notes}</p>}
                </div>
              </div>
              <div className="flex-none sm:pl-2">
                {s.status === 'confirmed' ? (
                  <SkillChip tone="success">
                    {justConfirmed === s.id ? <AnimatedCheck className="size-4" /> : <Check className="size-3.5" aria-hidden />}
                    Confirmed
                  </SkillChip>
                ) : s.canConfirm ? (
                  <Button size="sm" onClick={(e) => confirm(s.id, e.currentTarget)} disabled={isLoading} className="w-full sm:w-auto">
                    {isLoading && originalArgs?.sessionId === s.id ? 'Confirming…' : 'Confirm I learned this'}
                  </Button>
                ) : (
                  <SkillChip tone="warn">Waiting for {first}</SkillChip>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

function SideStatus({ label, done, total }: { label: string; done: number; total: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span>{label}</span>
      {done >= total ? (
        <SkillChip tone="success">Done</SkillChip>
      ) : (
        <SkillChip tone="warn" className="tabular-nums">
          {done} of {total} taught
        </SkillChip>
      )}
    </div>
  )
}

/** Right column: what I can do next, and how close the swap is to completion. */
export function NextStepCard({ swap }: { swap: SwapDetail }) {
  const first = firstName(partnerName(swap))
  const mine = swap.sessions.filter((s) => s.iTaught)
  const myUnconfirmed = mine.find((s) => s.status === 'logged')
  const toConfirm = swap.sessions.filter((s) => s.canConfirm).length

  if (swap.status === 'completed') {
    return (
      <Card title="Swap complete" titleId="done-title">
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
      </Card>
    )
  }

  return (
    <Card title="Completion" titleId="completion-title">
      <p className="text-sm text-muted-foreground">The exchange completes when both of you have taught every session and the other person confirmed it.</p>
      <div className="flex flex-col gap-2.5">
        <SideStatus label="You" done={swap.progress.iGave} total={swap.sessionsEach} />
        <SideStatus label={first} done={swap.progress.theyGave} total={swap.sessionsEach} />
      </div>

      {toConfirm > 0 && (
        <p className="flex items-start gap-2 rounded-[10px] bg-warn-bg p-3 text-sm text-warn">
          <Clock className="mt-0.5 size-4 flex-none" aria-hidden />
          {first} logged a session. Confirm it under “Sessions and notes” so it counts.
        </p>
      )}

      <div className="border-t border-border pt-4">
        {myUnconfirmed ? (
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Clock className="mt-0.5 size-4 flex-none" aria-hidden />
            Waiting for {first} to confirm your session {myUnconfirmed.number}. You can log the next one after that.
          </p>
        ) : mine.length >= swap.sessionsEach ? (
          <p className="flex items-start gap-2 text-sm text-success">
            <Check className="mt-0.5 size-4 flex-none" aria-hidden />
            You have taught all {swap.sessionsEach} sessions you promised.
          </p>
        ) : (
          <LogSessionForm
            key={mine.length}
            swapId={swap.id}
            number={mine.length + 1}
            skill={swap.iTeach.name}
            suggestedTopic={swap.plan?.iTeach[mine.length]?.title ?? ''}
            partnerFirst={first}
          />
        )}
      </div>
    </Card>
  )
}
