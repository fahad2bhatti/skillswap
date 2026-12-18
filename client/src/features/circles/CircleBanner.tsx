import { ArrowRight, Repeat2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCircleSuggestionsQuery, useCirclesQuery } from '@/api/circlesApi'
import { ProgressBar } from '@/components/ProgressBar'
import { CircleDiagram } from './CircleDiagram'

/** Dashboard: my open circle if I have one, otherwise the best circle found for me. */
export function CircleBanner() {
  const { data: circles } = useCirclesQuery()
  const open = circles?.find((c) => c.status === 'proposed' || c.status === 'active')
  const { data: suggestions } = useCircleSuggestionsQuery(undefined, { skip: !circles || Boolean(open) })
  const best = suggestions?.[0]

  if (open) {
    const me = open.members[open.myIndex]
    const teacher = open.members[(open.myIndex - 1 + open.members.length) % open.members.length]
    return (
      <Link
        to={`/circles/${open.id}`}
        className="spot spot-lift flex items-center gap-4 rounded-[20px] border border-border bg-card p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5"
      >
        <CircleDiagram size="xs" className="w-24 flex-none sm:w-28" members={open.members.map((m) => ({ name: m.name, isMe: m.isMe, teaches: m.teaches.name }))} />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-teach uppercase">
            <Repeat2 className="size-4" aria-hidden /> Your swap circle
          </span>
          <span className="font-bold">
            {open.status === 'proposed'
              ? 'Waiting for everyone to sign'
              : open.waitingForMe > 0
                ? `${open.waitingForMe} session${open.waitingForMe > 1 ? 's' : ''} to confirm`
                : `You learn ${teacher?.teaches.name} and teach ${me?.teaches.name}`}
          </span>
          <ProgressBar value={open.percent} label="Circle progress" />
        </div>
        <ArrowRight className="size-5 flex-none text-muted-foreground" aria-hidden />
      </Link>
    )
  }

  if (!best) return null
  const [me, next, last] = best.members
  return (
    <Link
      to="/discover#circles"
      className="spot spot-lift flex items-center gap-4 rounded-[20px] border border-border bg-[radial-gradient(120%_140%_at_100%_0%,#EEE9FB_0%,#FFFFFF_60%)] p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5"
    >
      <CircleDiagram size="xs" className="w-24 flex-none sm:w-28" members={best.members.map((m) => ({ name: m.name, isMe: m.id === me?.id, teaches: m.teaches.name }))} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-teach uppercase">
          <Repeat2 className="size-4" aria-hidden /> New · Swap circle found
        </span>
        <span className="font-bold">Nobody swaps {me?.learns.name} with you directly. Three of you can.</span>
        <span className="text-sm text-muted-foreground">
          You teach {next?.name.split(' ')[0]}, {next?.name.split(' ')[0]} teaches {last?.name.split(' ')[0]}, {last?.name.split(' ')[0]} teaches you.
        </span>
      </div>
      <ArrowRight className="size-5 flex-none text-muted-foreground" aria-hidden />
    </Link>
  )
}
