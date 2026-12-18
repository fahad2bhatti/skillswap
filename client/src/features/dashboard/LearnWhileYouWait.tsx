import { ChevronRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMeQuery } from '@/api/authApi'
import type { Dashboard } from '@/api/types'
import { Card } from '@/components/Card'
import { SkillLogo } from '@/components/SkillLogo'

/** Skills I want to learn that no running swap is teaching me yet, each with an AI learning path. */
export function LearnWhileYouWait({ data }: { data: Dashboard }) {
  const { data: me } = useMeQuery()
  const covered = new Set(data.activeSwaps.map((s) => s.theyTeach.id))
  const waiting = (me?.skills ?? []).filter((s) => s.type === 'learn' && !covered.has(s.skillId))
  if (waiting.length === 0) return null

  return (
    <Card
      title="Learn while you wait"
      titleId="learn-wait-title"
      action={
        <span className="flex items-center gap-1 text-sm font-semibold text-teach">
          <Sparkles className="size-4" aria-hidden />
          AI + web
        </span>
      }
    >
      <p className="text-sm text-muted-foreground">
        No swap partner for these yet. Get a roadmap with videos and docs found on the web today, and start on your own.
      </p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {waiting.map((s) => (
          <li key={s.skillId}>
            <Link
              to={`/learn/${s.skillId}`}
              className="lift flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex size-9 flex-none items-center justify-center rounded-lg bg-secondary">
                <SkillLogo name={s.name} className="size-5" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">{s.name}</span>
                <span className="text-sm text-muted-foreground">Learning path</span>
              </span>
              <ChevronRight className="size-5 flex-none text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
