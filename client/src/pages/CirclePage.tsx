import { Check, CircleSlash, Clock, PartyPopper, Scale, Video } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { errorMessage } from '@/api/baseApi'
import { useCircleActionMutation, useCircleQuery, useConfirmCircleSessionMutation, useLogCircleSessionMutation } from '@/api/circlesApi'
import type { CircleView } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { Card } from '@/components/Card'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { CountUp } from '@/components/CountUp'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { PageSkeleton } from '@/components/PageSkeleton'
import { SkillLogo } from '@/components/SkillLogo'
import { Button, buttonVariants } from '@/components/ui/button'
import { CircleDiagram } from '@/features/circles/CircleDiagram'
import { ago, firstName } from '@/lib/format'
import { burst, burstFrom, GOLD } from '@/lib/sparks'
import { cn } from '@/lib/utils'

const STEPS = ['Proposed', 'All signed', 'Learning', 'Complete'] as const
const stepOf = (c: CircleView) => (c.status === 'completed' ? 3 : c.status === 'active' ? (c.percent > 0 ? 2 : 1) : 0)

/** Bots still have something to do, so keep asking the server every 3 s. */
const botsBusy = (c: CircleView) => (c.status === 'proposed' || c.status === 'active') && c.members.some((m) => m.isBot)

function Stepper({ circle }: { circle: CircleView }) {
  const at = stepOf(circle)
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Circle progress">
      {STEPS.map((s, i) => (
        <li key={s} className="flex flex-col gap-1.5" aria-current={i === at ? 'step' : undefined}>
          <span className={cn('h-1.5 rounded-full', i <= at ? 'bg-gradient-to-r from-[#22C3E6] to-[#7046D8]' : 'bg-muted')} />
          <span className={cn('text-xs font-semibold', i <= at ? 'text-foreground' : 'text-muted-foreground')}>{s}</span>
        </li>
      ))}
    </ol>
  )
}

function SignPanel({ circle }: { circle: CircleView }) {
  const [act, { isLoading, originalArgs }] = useCircleActionMutation()
  const [dialog, setDialog] = useState(false)
  const me = circle.members[circle.myIndex]
  const others = circle.members.filter((m) => !m.isMe)
  const run = async (action: 'sign' | 'decline', el?: HTMLElement) => {
    try {
      await act({ id: circle.id, action }).unwrap()
      if (el) burstFrom(el)
      toast.success(action === 'sign' ? 'Signed. The circle starts when all three sign.' : 'Circle declined.')
      return true
    } catch (err) {
      toast.error(errorMessage(err))
      return false
    }
  }
  return (
    <Card title="Circle contract" titleId="sign-title">
      <p className="text-sm text-muted-foreground">
        Each of you teaches {circle.sessionsEach} sessions and learns {circle.sessionsEach}. Nothing starts until all three sign.
      </p>
      <ul className="flex flex-col gap-2">
        {circle.members.map((m) => (
          <li key={m.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
            <Avatar name={m.name} className="size-10" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold">{m.isMe ? 'You' : m.name}</span>
              <span className="text-sm text-muted-foreground">
                Teaches {m.teaches.name} to {m.teachesTo.id === me?.id ? 'you' : firstName(m.teachesTo.name)}
              </span>
            </span>
            {m.signed ? (
              <span className="flex items-center gap-1 rounded-full bg-success-bg px-2.5 py-1 text-xs font-bold text-success">
                <Check className="size-3.5" aria-hidden /> Signed
              </span>
            ) : (
              <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                <Clock className="size-3.5" aria-hidden /> Waiting
              </span>
            )}
          </li>
        ))}
      </ul>
      {others.some((m) => m.isBot && !m.signed) && (
        <p className="text-sm text-muted-foreground">{others.filter((m) => m.isBot).map((m) => firstName(m.name)).join(' and ')} are demo partners and sign within a few seconds.</p>
      )}
      <div className="grid grid-cols-2 gap-2">
        {me && !me.signed ? (
          <Button disabled={isLoading} onClick={(e) => run('sign', e.currentTarget)}>
            {isLoading && originalArgs?.action === 'sign' ? 'Signing…' : 'Sign the circle'}
          </Button>
        ) : (
          <span />
        )}
        <Button variant="destructive" disabled={isLoading} onClick={() => setDialog(true)}>
          Decline
        </Button>
      </div>
      <ConfirmDialog
        open={dialog}
        title="Decline this circle?"
        text="The other two will see it as declined. You can find another circle in Discover."
        confirmLabel="Decline"
        busy={isLoading}
        onConfirm={async () => (await run('decline')) && setDialog(false)}
        onClose={() => setDialog(false)}
      />
    </Card>
  )
}

function TurnPanel({ circle }: { circle: CircleView }) {
  const [log, logState] = useLogCircleSessionMutation()
  const [confirm, confirmState] = useConfirmCircleSessionMutation()
  const n = circle.members.length
  const me = circle.members[circle.myIndex]!
  const teacher = circle.members[(circle.myIndex - 1 + n) % n]!
  const mine = circle.sessions.filter((s) => s.iTaught)
  const waitingOnLearner = mine.some((s) => s.status === 'logged')
  const nextNumber = mine.length + 1
  const nextTopic = me.plan[nextNumber - 1]?.title
  const toConfirm = circle.sessions.filter((s) => s.canConfirm)

  return (
    <Card title="Your turn" titleId="turn-title">
      <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
        <span className="flex items-center gap-2 text-sm font-semibold text-teach">
          <SkillLogo name={me.teaches.name} className="size-4" /> You teach {me.teaches.name} to {firstName(me.teachesTo.name)}
        </span>
        <span className="text-sm text-muted-foreground">
          {me.given} of {circle.sessionsEach} confirmed
        </span>
        {mine.length < circle.sessionsEach ? (
          <Button
            disabled={logState.isLoading || waitingOnLearner}
            onClick={async (e) => {
              const el = e.currentTarget
              try {
                await log({ id: circle.id }).unwrap()
                burstFrom(el)
                toast.success(`Session logged. ${firstName(me.teachesTo.name)} confirms it.`)
              } catch (err) {
                toast.error(errorMessage(err))
              }
            }}
          >
            {waitingOnLearner ? `Waiting for ${firstName(me.teachesTo.name)} to confirm` : `Log session ${nextNumber}${nextTopic ? `: ${nextTopic}` : ''}`}
          </Button>
        ) : (
          <span className="text-sm font-semibold text-success">You taught every session you promised.</span>
        )}
      </div>
      <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
        <span className="flex items-center gap-2 text-sm font-semibold text-learn">
          <SkillLogo name={teacher.teaches.name} className="size-4" /> You learn {teacher.teaches.name} from {firstName(teacher.name)}
        </span>
        {toConfirm.length === 0 ? (
          <span className="text-sm text-muted-foreground">
            {teacher.given >= circle.sessionsEach ? 'All sessions received.' : `${teacher.given} of ${circle.sessionsEach} received. ${firstName(teacher.name)} logs the next one.`}
          </span>
        ) : (
          toConfirm.map((s) => (
            <div key={s.id} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 text-sm">
                Session {s.number}: <b>{s.topic}</b>
              </span>
              <Button
                size="sm"
                disabled={confirmState.isLoading}
                onClick={async (e) => {
                  const el = e.currentTarget
                  try {
                    await confirm({ sessionId: s.id, circleId: circle.id }).unwrap()
                    burstFrom(el)
                    toast.success('Confirmed. The circle ledger moved.')
                  } catch (err) {
                    toast.error(errorMessage(err))
                  }
                }}
              >
                Confirm
              </Button>
            </div>
          ))
        )}
      </div>
      {circle.meetUrl && (
        <a href={circle.meetUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'outline' })}>
          <Video className="size-4" aria-hidden /> Join the circle call
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </Card>
  )
}

function GroupLedger({ circle }: { circle: CircleView }) {
  const even = circle.members.every((m) => m.balance === 0)
  return (
    <Card
      title="Circle ledger"
      titleId="cl-title"
      action={
        <span className="flex items-center gap-1 text-sm font-semibold text-teach">
          <Scale className="size-4" aria-hidden /> Splitwise for skills
        </span>
      }
    >
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="pb-2 font-medium">Person</th>
            <th className="pb-2 text-right font-medium">Gave</th>
            <th className="pb-2 text-right font-medium">Got</th>
            <th className="pb-2 text-right font-medium">Balance</th>
          </tr>
        </thead>
        <tbody>
          {circle.members.map((m) => (
            <tr key={m.id} className="border-t border-border">
              <td className="py-2.5">
                <span className="flex items-center gap-2 font-semibold">
                  <Avatar name={m.name} className="size-7" />
                  {m.isMe ? 'You' : firstName(m.name)}
                </span>
              </td>
              <td className="py-2.5 text-right tabular-nums">{m.given}</td>
              <td className="py-2.5 text-right tabular-nums">{m.received}</td>
              <td className={cn('py-2.5 text-right font-bold tabular-nums', m.balance > 0 ? 'text-success' : m.balance < 0 ? 'text-destructive' : '')}>
                {m.balance > 0 ? `+${m.balance}` : m.balance}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={cn('rounded-[10px] p-3 text-sm', even ? 'bg-success-bg text-success' : 'bg-muted text-muted-foreground')}>
        {even
          ? 'Everyone is even. In a circle nobody owes one person: you give to the next and get from the one before.'
          : 'A plus means that person has given more than they got so far. It evens out as the loop goes round.'}
      </p>
    </Card>
  )
}

function Plans({ circle }: { circle: CircleView }) {
  const done = (teacherId: string, number: number) =>
    circle.sessions.some((s) => s.teacherId === teacherId && s.number === number && s.status === 'confirmed')
  return (
    <Card
      title="Session plans"
      titleId="plans-title"
      action={circle.planSource === 'ai' ? <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-teach">Written by AI</span> : undefined}
    >
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {circle.members.map((m) => (
          <section key={m.id} className={cn('flex flex-col gap-2 rounded-xl border p-3', m.isMe ? 'border-primary/40 bg-accent/40' : 'border-border')}>
            <h3 className="flex items-center gap-2 text-sm font-bold">
              <SkillLogo name={m.teaches.name} className="size-4" />
              {m.isMe ? 'You' : firstName(m.name)} → {m.teachesTo.id === circle.members[circle.myIndex]?.id ? 'you' : firstName(m.teachesTo.name)}: {m.teaches.name}
            </h3>
            <ol className="flex flex-col gap-2">
              {m.plan.map((step, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <span
                    className={cn(
                      'flex size-6 flex-none items-center justify-center rounded-full text-xs font-bold',
                      done(m.id, i + 1) ? 'bg-success text-white' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {done(m.id, i + 1) ? <Check className="size-3.5" aria-hidden /> : i + 1}
                  </span>
                  <span className="flex flex-col">
                    <span className="font-semibold">{step.title}</span>
                    <span className="text-muted-foreground">{step.goal}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </Card>
  )
}

function Activity({ circle }: { circle: CircleView }) {
  const name = (id: string) => {
    const m = circle.members.find((x) => x.id === id)
    return m?.isMe ? 'You' : firstName(m?.name ?? 'Someone')
  }
  const items = [...circle.sessions].reverse().slice(0, 8)
  if (items.length === 0) return null
  return (
    <Card title="Activity" titleId="act-title">
      <ul className="flex flex-col gap-2">
        {items.map((s) => (
          <li key={s.id} className="flex items-center gap-2 text-sm">
            <span className={cn('size-2 flex-none rounded-full', s.status === 'confirmed' ? 'bg-success' : 'bg-warn')} />
            <span className="min-w-0 flex-1">
              <b>{name(s.teacherId)}</b> taught <b>{name(s.learnerId)}</b> session {s.number}: {s.topic}
            </span>
            <span className="flex-none text-muted-foreground">{s.status === 'confirmed' ? 'confirmed' : 'to confirm'}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function CirclePage() {
  const { id = '' } = useParams()
  const [poll, setPoll] = useState(0)
  const { data: circle, isLoading, isError, error, refetch } = useCircleQuery(id, { pollingInterval: poll, refetchOnMountOrArgChange: true })
  const shouldPoll = circle ? botsBusy(circle) : false
  if ((shouldPoll ? 3000 : 0) !== poll) setPoll(shouldPoll ? 3000 : 0)

  // Celebrate once when the loop closes while the page is open.
  const was = useRef(circle?.status)
  useEffect(() => {
    if (was.current && was.current !== 'completed' && circle?.status === 'completed') {
      burst(window.innerWidth / 2, window.innerHeight / 3, { colors: GOLD, count: 90 })
    }
    was.current = circle?.status
  }, [circle?.status])

  if (isLoading) return <PageSkeleton />
  if (isError || !circle) return <ErrorState error={error} onRetry={refetch} />

  const others = circle.members.filter((m) => !m.isMe).map((m) => firstName(m.name))
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Swap circle" subtitle={`You, ${others.join(' and ')} · started ${ago(circle.createdAt)}`} back="/swaps" />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-label="The circle" className="flex flex-col gap-4 rounded-2xl border border-border bg-[radial-gradient(120%_120%_at_0%_0%,#E8F6FA_0%,#EEE9FB_55%,#FDF0EC_100%)] p-5">
          <Stepper circle={circle} />
          <CircleDiagram
            className="mx-auto max-w-[460px]"
            sessionsEach={circle.status === 'proposed' ? undefined : circle.sessionsEach}
            members={circle.members.map((m) => ({ name: m.name, isMe: m.isMe, signed: circle.status === 'proposed' ? m.signed : undefined, teaches: m.teaches.name, given: m.given }))}
            center={
              <>
                <span className="text-3xl font-bold tabular-nums">
                  {circle.status === 'proposed' ? `${circle.members.filter((m) => m.signed).length}/3` : <CountUp value={circle.percent} suffix="%" />}
                </span>
                <span className="text-xs font-semibold text-muted-foreground">{circle.status === 'proposed' ? 'signed' : 'of the loop done'}</span>
              </>
            }
          />
        </section>

        <div className="flex flex-col gap-5">
          {circle.status === 'proposed' && <SignPanel circle={circle} />}
          {circle.status === 'active' && <TurnPanel circle={circle} />}
          {circle.status === 'completed' && (
            <Card>
              <div className="flex items-center gap-3">
                <PartyPopper className="size-8 text-warn" aria-hidden />
                <div className="flex flex-col">
                  <span className="text-lg font-bold">Circle complete</span>
                  <span className="text-sm text-muted-foreground">
                    All three taught {circle.sessionsEach} sessions and learned {circle.sessionsEach}. Nobody owes anyone.
                  </span>
                </div>
              </div>
              <Link to="/discover#circles" className={buttonVariants({ variant: 'outline' })}>
                Find another circle
              </Link>
            </Card>
          )}
          {circle.status === 'declined' && (
            <Card>
              <div className="flex items-center gap-3">
                <CircleSlash className="size-6 text-muted-foreground" aria-hidden />
                <span className="font-semibold">This circle was declined.</span>
              </div>
              <Link to="/discover#circles" className={buttonVariants({ variant: 'outline' })}>
                Find another circle
              </Link>
            </Card>
          )}
          {circle.status !== 'proposed' && <GroupLedger circle={circle} />}
        </div>
      </div>

      <Plans circle={circle} />
      <Activity circle={circle} />
    </div>
  )
}
