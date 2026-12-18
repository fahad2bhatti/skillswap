import { Repeat2 } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useCircleSuggestionsQuery, useCirclesQuery } from '@/api/circlesApi'
import { ProgressBar } from '@/components/ProgressBar'
import { CircleDiagram } from './CircleDiagram'
import { CircleSuggestionCard } from './CircleSuggestionCard'

/** Discover: three-way loops for skills no single partner can swap with me. */
export function CircleSuggestions() {
  const { data } = useCircleSuggestionsQuery(undefined, { refetchOnMountOrArgChange: 30 })
  // /discover#circles scrolls here once the suggestions have arrived.
  useEffect(() => {
    if (data?.length && window.location.hash === '#circles') document.getElementById('circles')?.scrollIntoView({ block: 'start' })
  }, [data])
  if (!data?.length) return null
  return (
    <section id="circles" aria-labelledby="circles-title" className="flex scroll-mt-24 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="circles-title" className="flex items-center gap-2 text-xl font-bold">
          <Repeat2 className="size-5 text-teach" aria-hidden />
          Swap circles
          <span className="rounded-full bg-gradient-to-r from-[#22C3E6] via-[#7046D8] to-[#FF7A6B] px-2 py-0.5 text-[11px] font-bold text-white">NEW</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          When nobody swaps a skill with you directly, three people can: you teach one, they teach another, and that person teaches you.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {data.slice(0, 2).map((s) => (
          <CircleSuggestionCard key={s.key} suggestion={s} />
        ))}
      </div>
    </section>
  )
}

/** Swaps page: my circles above my pair swaps. */
export function MyCircles() {
  const { data } = useCirclesQuery()
  if (!data?.length) return null
  return (
    <section aria-labelledby="my-circles" className="flex flex-col gap-2">
      <h2 id="my-circles" className="flex items-center gap-2 text-base font-bold">
        <Repeat2 className="size-5 text-teach" aria-hidden /> Swap circles
      </h2>
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {data.map((c) => (
          <li key={c.id}>
            <Link
              to={`/circles/${c.id}`}
              className="spot spot-lift flex items-center gap-4 rounded-xl border border-border bg-card p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CircleDiagram size="xs" className="w-24 flex-none" members={c.members.map((m) => ({ name: m.name, isMe: m.isMe, teaches: m.teaches.name }))} />
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="font-semibold">You, {c.members.filter((m) => !m.isMe).map((m) => m.name.split(' ')[0]).join(' and ')}</span>
                <span className="text-sm text-muted-foreground capitalize">
                  {c.status}
                  {c.waitingForMe ? ` · ${c.waitingForMe} to confirm` : ''}
                </span>
                {c.status !== 'proposed' && c.status !== 'declined' && <ProgressBar value={c.percent} label="Circle progress" />}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
