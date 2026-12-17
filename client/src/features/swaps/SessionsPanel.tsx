import { format } from 'date-fns'
import { Check, Clock, Video } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { errorMessage } from '@/api/baseApi'
import { useConfirmSessionMutation } from '@/api/swapsApi'
import type { SwapDetail } from '@/api/types'
import { AnimatedCheck } from '@/components/AnimatedCheck'
import { ProgressBar } from '@/components/ProgressBar'
import { SkillChip } from '@/components/SkillChip'
import { Button } from '@/components/ui/button'
import { ago, firstName } from '@/lib/format'
import { cn } from '@/lib/utils'
import { LogSessionForm } from './LogSessionForm'

/** Active/completed swap: progress, meeting link, logging and confirming sessions. */
export function SessionsPanel({ swap }: { swap: SwapDetail }) {
  const [confirmSession, { isLoading: confirming, originalArgs }] = useConfirmSessionMutation()
  const [justConfirmed, setJustConfirmed] = useState<string | null>(null)
  const first = firstName(swap.partner?.name ?? 'Your partner')
  const { progress, sessionsEach } = swap
  const mine = swap.sessions.filter((s) => s.iTaught)
  const myUnconfirmed = mine.find((s) => s.status === 'logged')
  const active = swap.status === 'active'

  const confirm = async (sessionId: string) => {
    try {
      await confirmSession({ sessionId, swapId: swap.id }).unwrap()
      setJustConfirmed(sessionId)
      toast.success('Session confirmed. It now counts on the ledger.')
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      <section aria-labelledby="progress-title" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="progress-title" className="text-base font-bold">
            Progress
          </h2>
          <span className="text-2xl font-bold tabular-nums">{progress.percent}%</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-sm">
            You taught <strong className="tabular-nums">{progress.iGave}/{sessionsEach}</strong> {swap.iTeach.name}
          </span>
          <ProgressBar value={(100 * progress.iGave) / sessionsEach} label={`Sessions you taught`} />
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-sm">
            {first} taught <strong className="tabular-nums">{progress.theyGave}/{sessionsEach}</strong> {swap.theyTeach.name}
          </span>
          <ProgressBar value={(100 * progress.theyGave) / sessionsEach} label={`Sessions ${first} taught`} tone="learn" />
        </div>
        {active && swap.meetUrl && (
          <a
            href={swap.meetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] border border-input bg-card px-4 font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <Video className="size-5" aria-hidden />
            Join session on Jitsi
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
      </section>

      <section aria-labelledby="sessions-title" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <h2 id="sessions-title" className="text-base font-bold">
          Sessions
        </h2>

        {active &&
          (myUnconfirmed ? (
            <p className="flex items-start gap-2 rounded-[10px] bg-warn-bg p-3 text-sm text-warn">
              <Clock className="mt-0.5 size-4 flex-none" aria-hidden />
              Waiting for {first} to confirm session {myUnconfirmed.number}. You can log the next one after that.
            </p>
          ) : mine.length >= sessionsEach ? (
            <p className="flex items-start gap-2 rounded-[10px] bg-success-bg p-3 text-sm text-success">
              <Check className="mt-0.5 size-4 flex-none" aria-hidden />
              You have taught all {sessionsEach} sessions you promised.
            </p>
          ) : (
            <LogSessionForm
              key={mine.length}
              swapId={swap.id}
              number={mine.length + 1}
              suggestedTopic={swap.plan?.iTeach[mine.length]?.title ?? ''}
              partnerFirst={first}
            />
          ))}

        {swap.sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sessions yet. Meet on Jitsi, then log what you taught.</p>
        ) : (
          <ol className="flex flex-col divide-y divide-border">
            {[...swap.sessions].reverse().map((s) => {
              const when = s.scheduledAt ? format(new Date(s.scheduledAt), 'd MMM') : null
              return (
                <li key={s.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      className={cn(
                        'flex size-9 flex-none items-center justify-center rounded-full text-sm font-bold',
                        s.iTaught ? 'bg-teach-bg text-teach' : 'bg-learn-bg text-learn',
                      )}
                      aria-hidden
                    >
                      {s.number}
                    </span>
                    <div className="flex min-w-0 flex-col">
                      <span className="font-semibold">{s.topic}</span>
                      <span className="text-sm text-muted-foreground">
                        {s.iTaught ? `You taught ${swap.iTeach.name}` : `${first} taught ${swap.theyTeach.name}`}
                        {when && ` · ${when}`}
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
                      <Button size="sm" onClick={() => confirm(s.id)} disabled={confirming} className="w-full sm:w-auto">
                        {confirming && originalArgs?.sessionId === s.id ? 'Confirming…' : 'Confirm I learned this'}
                      </Button>
                    ) : (
                      <SkillChip tone="warn">Waiting for {first}</SkillChip>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </>
  )
}
