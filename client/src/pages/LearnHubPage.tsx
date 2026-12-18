import { CheckCircle2, ChevronRight, PlayCircle, Search, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMeQuery } from '@/api/authApi'
import { useMyLearningQuery } from '@/api/learningApi'
import { useSkillsQuery } from '@/api/profileApi'
import { SkillLogo } from '@/components/SkillLogo'

const POINTS = [
  { icon: Sparkles, text: 'A step-by-step roadmap for your level' },
  { icon: PlayCircle, text: 'Real YouTube lessons found on the web today' },
  { icon: CheckCircle2, text: 'Every link is checked before you see it' },
]

/** Entry to the AI learning path: my learn skills first, then any skill. */
export function LearnHubPage() {
  const { data: me } = useMeQuery()
  const { data: skills = [] } = useSkillsQuery()
  const [q, setQ] = useState('')
  const { data: journey = [] } = useMyLearningQuery()
  const progressOf = new Map(journey.map((j) => [j.skill.id, j]))
  const status = (id: number, fallback: string) => {
    const j = progressOf.get(id)
    return !j ? fallback : j.completedAt ? 'Roadmap finished' : `${j.done} of ${j.total} steps done`
  }
  const mine = (me?.skills ?? []).filter((s) => s.type === 'learn')
  const shown = useMemo(() => skills.filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase())), [skills, q])

  return (
    <div className="flex flex-col gap-6">
      <section className="relative overflow-hidden rounded-[24px] bg-[radial-gradient(120%_120%_at_0%_0%,#E8F6FA_0%,#EEE9FB_55%,#FDF0EC_100%)] p-6 sm:p-8">
        <span className="w-fit rounded-full bg-gradient-to-r from-[#22C3E6] via-[#7046D8] to-[#FF7A6B] px-3 py-1 text-xs font-bold tracking-wide text-white">
          NEW · AI + WEB SEARCH
        </span>
        <h1 className="mt-3 text-2xl leading-tight font-bold lg:text-[32px]">AI Learning Path</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground lg:text-[17px]">
          No swap partner for a skill yet? Don&apos;t wait. AI searches the web and builds you a roadmap with videos and docs, so you can start today and swap later to go faster.
        </p>
        <ul className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2 rounded-xl bg-card/80 px-3 py-2.5 text-sm font-medium backdrop-blur">
              <Icon className="size-4 flex-none text-teach" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </section>

      {mine.length > 0 && (
        <section aria-labelledby="mine-title" className="flex flex-col gap-3">
          <h2 id="mine-title" className="text-[17px] font-bold">
            Skills you want to learn
          </h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((s) => (
              <li key={s.skillId}>
                <SkillTile id={s.skillId} name={s.name} sub={status(s.skillId, 'Open my learning path')} percent={progressOf.get(s.skillId)?.percent} big />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="any-title" className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="any-title" className="text-[17px] font-bold">
            Or pick any skill
          </h2>
          <label className="relative sm:w-72">
            <span className="sr-only">Search skills</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search skills"
              className="h-11 w-full rounded-xl border border-border bg-card pr-3 pl-9 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((s) => (
            <li key={s.id}>
              <SkillTile id={s.id} name={s.name} sub={status(s.id, s.category)} percent={progressOf.get(s.id)?.percent} />
            </li>
          ))}
        </ul>
        {shown.length === 0 && <p className="text-muted-foreground">No skill matches “{q}”.</p>}
      </section>
    </div>
  )
}

function SkillTile({ id, name, sub, big, percent }: { id: number; name: string; sub: string; big?: boolean; percent?: number }) {
  return (
    <Link
      to={`/learn/${id}`}
      className={`spot spot-lift flex items-center gap-3 rounded-xl border border-border bg-card px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring ${big ? 'min-h-[72px]' : 'min-h-14'}`}
    >
      <span className={`flex flex-none items-center justify-center rounded-lg bg-secondary ${big ? 'size-11' : 'size-9'}`}>
        <SkillLogo name={name} className={big ? 'size-6' : 'size-5'} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-semibold">{name}</span>
        <span className={percent === 100 ? 'truncate text-sm font-semibold text-success' : 'truncate text-sm text-muted-foreground'}>{sub}</span>
        {percent !== undefined && percent < 100 && (
          <span className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <span className="block h-full rounded-full bg-gradient-to-r from-[#22C3E6] to-[#7046D8]" style={{ width: `${Math.max(percent, 4)}%` }} />
          </span>
        )}
      </span>
      <ChevronRight className="size-5 flex-none text-muted-foreground" aria-hidden />
    </Link>
  )
}
