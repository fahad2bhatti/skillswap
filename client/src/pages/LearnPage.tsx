import { BookOpen, ExternalLink, GraduationCap, PlayCircle, Search, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { Link, useParams } from 'react-router-dom'
import { useMeQuery } from '@/api/authApi'
import { useLearningPathQuery } from '@/api/learningApi'
import type { LearningResource, SkillLevel } from '@/api/types'
import { Card } from '@/components/Card'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { SkillChip } from '@/components/SkillChip'
import { SkillLogo } from '@/components/SkillLogo'
import { Skeleton } from '@/components/ui/skeleton'
import { buttonVariants } from '@/components/ui/button'
import { staggerItem, staggerList } from '@/lib/motion'

const isVideo = (r: LearningResource) => r.type === 'video' || r.type === 'playlist'

function VideoCard({ r }: { r: LearningResource }) {
  return (
    <motion.li variants={staggerItem}>
      <a
        href={r.url}
        target="_blank"
        rel="noopener noreferrer"
        className="lift group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {r.thumbnail ? (
          <span className="relative block aspect-video bg-muted">
            <img src={r.thumbnail} alt="" loading="lazy" className="size-full object-cover" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-150 group-hover:bg-black/20">
              <PlayCircle className="size-12 text-white drop-shadow" aria-hidden />
            </span>
            {r.type === 'playlist' && (
              <span className="absolute right-2 bottom-2 rounded-md bg-black/75 px-2 py-0.5 text-xs font-semibold text-white">Playlist</span>
            )}
          </span>
        ) : (
          <span className="flex aspect-video items-center justify-center bg-secondary">
            <Search className="size-8 text-muted-foreground" aria-hidden />
          </span>
        )}
        <span className="flex flex-1 flex-col gap-1 p-3">
          <span className="line-clamp-2 font-semibold">{r.title}</span>
          <span className="text-sm text-muted-foreground">{r.source}</span>
          {r.why && <span className="text-sm text-muted-foreground">{r.why}</span>}
          <span className="sr-only">(opens YouTube in a new tab)</span>
        </span>
      </a>
    </motion.li>
  )
}

function LinkRow({ r }: { r: LearningResource }) {
  const Icon = r.type === 'docs' ? BookOpen : GraduationCap
  return (
    <li>
      <a
        href={r.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-start gap-3 py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex size-9 flex-none items-center justify-center rounded-lg bg-teach-bg text-teach">
          <Icon className="size-[18px]" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-semibold underline-offset-4 hover:underline">{r.title}</span>
          <span className="text-sm text-muted-foreground">
            {r.source} · {r.type === 'docs' ? 'Official docs' : r.type === 'course' ? 'Free course' : 'Article'}
          </span>
          {r.why && <span className="text-sm text-muted-foreground">{r.why}</span>}
        </span>
        <ExternalLink className="mt-1 size-4 flex-none text-muted-foreground" aria-hidden />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    </li>
  )
}

function Loading({ skill }: { skill?: string }) {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <p className="flex items-center gap-2 rounded-xl border border-border bg-card p-4 text-muted-foreground" role="status">
        <Sparkles className="size-5 flex-none text-teach" aria-hidden />
        Searching the web for the best free {skill ?? ''} resources and checking every link. The first time takes up to 30 seconds.
      </p>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  )
}

/** "Learn while you wait": an AI roadmap and checked links for one skill. */
export function LearnPage() {
  const skillId = Number(useParams().skillId)
  const { data: me } = useMeQuery()
  const mine = me?.skills.find((s) => s.skillId === skillId && s.type === 'learn')
  const level: SkillLevel = mine?.level ?? 'beginner'
  const { data, isLoading, isFetching, isError, error, refetch } = useLearningPathQuery({ skillId, level }, { skip: !Number.isFinite(skillId) || !me })
  const name = data?.skill.name ?? mine?.name

  const videos = (data?.resources ?? []).filter(isVideo)
  const reading = (data?.resources ?? []).filter((r) => !isVideo(r))

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={name ? `Learn ${name}` : 'Learning path'}
        back="/home"
        subtitle="No swap partner yet? Start on your own today, then swap to go faster."
        action={
          name ? (
            <Link to={`/discover?q=${encodeURIComponent(name)}`} className={buttonVariants({ variant: 'outline', className: 'hidden sm:inline-flex' })}>
              Find a {name} partner
            </Link>
          ) : undefined
        }
      />

      {isLoading || (isFetching && !data) || !me ? (
        <Loading skill={name} />
      ) : isError || !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <SkillChip tone="learn" skill={data.skill.name}>
              {data.skill.name}
            </SkillChip>
            <SkillChip tone="neutral">Starting level: {level}</SkillChip>
            {data.searched ? (
              <SkillChip tone="success">
                <Sparkles className="size-3.5" aria-hidden />
                Found on the web by AI · links checked
              </SkillChip>
            ) : (
              <SkillChip tone="warn">Web search unavailable: showing official guides</SkillChip>
            )}
          </div>

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <Card title="Your roadmap" titleId="roadmap-title">
              <ol className="relative flex flex-col gap-5 border-l-2 border-border pl-6">
                {data.roadmap.map((step, i) => (
                  <li key={step.title} className="relative flex flex-col gap-1.5">
                    <span className="absolute top-0 -left-[37px] flex size-7 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                      {i + 1}
                    </span>
                    <span className="font-semibold">{step.title}</span>
                    <span className="text-sm text-muted-foreground">{step.goal}</span>
                    {step.topics.length > 0 && (
                      <span className="flex flex-wrap gap-1.5">
                        {step.topics.map((t) => (
                          <SkillChip key={t} tone="neutral">
                            {t}
                          </SkillChip>
                        ))}
                      </span>
                    )}
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${data.skill.name} ${step.title}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-fit items-center gap-1.5 text-sm font-semibold text-teach underline-offset-4 hover:underline"
                    >
                      <PlayCircle className="size-4" aria-hidden />
                      Videos for this step
                      <span className="sr-only">(opens YouTube in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ol>
            </Card>

            <div className="flex flex-col gap-5">
              <Card title="Watch" titleId="watch-title">
                <motion.ul variants={staggerList} initial="hidden" animate="show" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {videos.map((r) => (
                    <VideoCard key={r.url} r={r} />
                  ))}
                </motion.ul>
              </Card>
              {reading.length > 0 && (
                <Card title="Read and practise" titleId="read-title">
                  <ul className="flex flex-col divide-y divide-border border-t border-border">
                    {reading.map((r) => (
                      <LinkRow key={r.url} r={r} />
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          </div>

          <section className="flex flex-col items-start gap-3 rounded-xl border border-border bg-accent p-5 sm:flex-row sm:items-center">
            <SkillLogo name={data.skill.name} className="size-8" />
            <p className="flex-1">
              <strong>Learning alone is slower.</strong> Someone who knows {data.skill.name} may want what you can teach.
            </p>
            <Link to={`/discover?q=${encodeURIComponent(data.skill.name)}`} className={buttonVariants()}>
              Find a swap partner
            </Link>
          </section>
        </>
      )}
    </div>
  )
}
