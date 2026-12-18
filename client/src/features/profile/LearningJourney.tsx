import { Map as MapIcon, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { LearningJourneyItem } from '@/api/types'
import { ProgressBar } from '@/components/ProgressBar'
import { SkillLogo } from '@/components/SkillLogo'
import { ago } from '@/lib/format'

/**
 * Roadmaps this person is working through or has finished on SkillSwap's AI learning paths.
 * On my own profile each row links back to the roadmap.
 */
export function LearningJourney({ items, mine }: { items: LearningJourneyItem[]; mine?: boolean }) {
  if (items.length === 0) {
    if (!mine) return null
    return (
      <section aria-labelledby="journey-title" className="flex flex-col gap-2 rounded-xl border border-dashed border-border bg-card p-4">
        <h2 id="journey-title" className="flex items-center gap-2 text-base font-bold">
          <MapIcon className="size-5 text-teach" aria-hidden /> Learning journey
        </h2>
        <p className="text-sm text-muted-foreground">
          Start an AI learning path and your progress shows here.{' '}
          <Link to="/learn" className="font-semibold text-teach underline-offset-4 hover:underline">
            Pick a skill
          </Link>
        </p>
      </section>
    )
  }
  const finished = items.filter((i) => i.completedAt)
  const going = items.filter((i) => !i.completedAt)
  return (
    <section aria-labelledby="journey-title" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="journey-title" className="flex items-center gap-2 text-base font-bold whitespace-nowrap">
          <MapIcon className="size-5 text-teach" aria-hidden /> Learning journey
        </h2>
        {finished.length > 0 && (
          <span className="flex items-center gap-1 rounded-full bg-[#C9A24B]/15 px-2.5 py-0.5 text-xs font-bold text-[#8A6A1F]">
            <Trophy className="size-3.5" aria-hidden /> {finished.length} roadmap{finished.length > 1 ? 's' : ''} finished
          </span>
        )}
      </div>
      <ul className="flex flex-col gap-3">
        {[...going, ...finished].map((i) => {
          const row = (
            <span className="flex items-center gap-3">
              <span className="flex size-10 flex-none items-center justify-center rounded-lg bg-secondary">
                {i.completedAt ? <Trophy className="size-5 text-[#B08A2E]" aria-hidden /> : <SkillLogo name={i.skill.name} className="size-5" />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <span className="font-semibold">{i.skill.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {i.completedAt ? `Finished ${ago(i.completedAt)}` : `${i.done} of ${i.total} steps`}
                  </span>
                </span>
                {!i.completedAt && <ProgressBar value={i.percent} label={`${i.skill.name} roadmap progress`} />}
                {!i.completedAt && i.nextStepTitle && <span className="truncate text-sm text-muted-foreground">Next: {i.nextStepTitle}</span>}
              </span>
            </span>
          )
          return (
            <li key={i.skill.id}>
              {mine ? (
                <Link to={`/learn/${i.skill.id}`} className="-m-2 block rounded-lg p-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
                  {row}
                </Link>
              ) : (
                row
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
