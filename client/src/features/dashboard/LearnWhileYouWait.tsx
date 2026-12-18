import { ArrowRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMeQuery } from '@/api/authApi'
import { useMyLearningQuery } from '@/api/learningApi'
import { ProgressBar } from '@/components/ProgressBar'
import type { Dashboard } from '@/api/types'
import { SkillLogo } from '@/components/SkillLogo'

/** Top-of-dashboard banner for the AI learning path, with the skills no swap is teaching me yet. */
export function LearnWhileYouWait({ data }: { data: Dashboard }) {
  const { data: me } = useMeQuery()
  const covered = new Set(data.activeSwaps.map((s) => s.theyTeach.id))
  const waiting = (me?.skills ?? []).filter((s) => s.type === 'learn' && !covered.has(s.skillId))
  // The roadmap I touched last and haven't finished: pick up exactly where I left off.
  const { data: journey = [] } = useMyLearningQuery()
  const current = journey.find((j) => !j.completedAt)
  const progressOf = new Map(journey.map((j) => [j.skill.id, j]))

  return (
    <section
      aria-labelledby="learn-wait-title"
      className="spot relative overflow-hidden rounded-[20px] border border-border bg-[radial-gradient(120%_140%_at_0%_0%,#E8F6FA_0%,#EEE9FB_55%,#FDF0EC_100%)] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 2xl:flex-row 2xl:items-center 2xl:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <span className="flex w-fit items-center gap-1.5 rounded-full bg-gradient-to-r from-[#22C3E6] via-[#7046D8] to-[#FF7A6B] px-3 py-1 text-xs font-bold tracking-wide text-white">
            <Sparkles className="size-3.5" aria-hidden />
            NEW · AI LEARNING PATH
          </span>
          <h2 id="learn-wait-title" className="text-xl font-bold">
            {current ? `Continue learning ${current.skill.name}` : waiting.length > 0 ? 'Learn while you wait for a partner' : 'Learn any skill with AI'}
          </h2>
          {current ? (
            <div className="flex max-w-xl flex-col gap-1.5">
              <ProgressBar value={current.percent} label={`${current.skill.name} roadmap progress`} />
              <p className="text-sm text-muted-foreground">
                {current.done} of {current.total} steps done{current.nextStepTitle ? ` · Next: ${current.nextStepTitle}` : ''}
              </p>
            </div>
          ) : (
            <p className="max-w-2xl text-sm text-muted-foreground">
              AI searches the web for a roadmap, YouTube lessons and docs. Every link is checked before you see it.
            </p>
          )}
        </div>
        <Link
          to={current ? `/learn/${current.skill.id}` : '/learn'}
          className="btn-shimmer inline-flex min-h-11 flex-none items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {current ? 'Continue where I left off' : 'Open AI Learning Path'}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      {waiting.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {waiting.map((s) => (
            <li key={s.skillId}>
              <Link
                to={`/learn/${s.skillId}`}
                className="flex min-h-11 items-center gap-2 rounded-full border border-border bg-card/90 px-4 font-semibold outline-none transition hover:-translate-y-0.5 hover:border-input hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring"
              >
                <SkillLogo name={s.name} className="size-5" />
                {s.name}
                {progressOf.get(s.skillId) && (
                  <span className="text-xs font-bold text-teach">
                    {progressOf.get(s.skillId)!.completedAt ? '✓' : `${progressOf.get(s.skillId)!.done}/${progressOf.get(s.skillId)!.total}`}
                  </span>
                )}
                <span className="sr-only">: open learning path</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
