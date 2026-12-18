import { BadgeCheck, BookOpen, Check, ExternalLink, Flag, GraduationCap, PlayCircle, RotateCcw, Search, Sparkles, Trophy } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useMeQuery } from '@/api/authApi'
import { errorMessage } from '@/api/baseApi'
import { useLearningPathQuery, useMarkResourceMutation, useMarkStepMutation, useStartLearningMutation, useStopLearningMutation } from '@/api/learningApi'
import type { LearningPath, LearningResource, SkillLevel } from '@/api/types'
import { Card } from '@/components/Card'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { ProgressBar } from '@/components/ProgressBar'
import { SkillChip } from '@/components/SkillChip'
import { SkillLogo } from '@/components/SkillLogo'
import { Skeleton } from '@/components/ui/skeleton'
import { Button, buttonVariants } from '@/components/ui/button'
import { ago } from '@/lib/format'
import { staggerItem, staggerList } from '@/lib/motion'
import { burst, burstFrom, GOLD } from '@/lib/sparks'
import { cn } from '@/lib/utils'

/** Small "I did this" switch under a video or next to a link. */
function DoneToggle({ done, onToggle, label, verb, compact }: { done?: boolean; onToggle: () => void; label: string; verb: string; compact?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={Boolean(done)}
      onClick={onToggle}
      className={cn(
        'flex flex-none items-center gap-1.5 rounded-full border text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
        compact ? 'min-h-9 px-3' : 'min-h-9 w-fit px-3',
        done ? 'border-success/30 bg-success-bg text-success' : 'border-border text-muted-foreground hover:bg-muted',
      )}
    >
      <Check className="size-4" aria-hidden />
      {done ? verb : `Mark ${verb.toLowerCase()}`}
      <span className="sr-only">: {label}</span>
    </button>
  )
}

const isVideo = (r: LearningResource) => r.type === 'video' || r.type === 'playlist'

function VideoCard({ r, done, onToggle }: { r: LearningResource; done?: boolean; onToggle?: () => void }) {
  return (
    <motion.li variants={staggerItem} className="flex flex-col gap-1.5">
      <a
        href={r.url}
        target="_blank"
        rel="noopener noreferrer"
        className="lift group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {r.thumbnail ? (
          <span className="relative block aspect-video bg-muted">
            <img src={r.thumbnail} alt="" loading="lazy" className={cn('size-full object-cover', done && 'opacity-60')} />
            {done && (
              <span className="absolute top-2 left-2 flex items-center gap-1 rounded-md bg-success px-2 py-0.5 text-xs font-bold text-white">
                <Check className="size-3.5" aria-hidden /> Watched
              </span>
            )}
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
      {onToggle && <DoneToggle done={done} onToggle={onToggle} label={r.title} verb="Watched" />}
    </motion.li>
  )
}

function LinkRow({ r, done, onToggle }: { r: LearningResource; done?: boolean; onToggle?: () => void }) {
  const Icon = r.type === 'docs' ? BookOpen : GraduationCap
  return (
    <li className="flex items-start gap-2 py-3">
      <a
        href={r.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-w-0 flex-1 items-start gap-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
      {onToggle && <DoneToggle done={done} onToggle={onToggle} label={r.title} verb="Read" compact />}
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

/** Start, continue or finish the roadmap; the state at the top of the page. */
function ProgressPanel({ path, level }: { path: LearningPath; level: SkillLevel }) {
  const [start, starting] = useStartLearningMutation()
  const [stop, stopping] = useStopLearningMutation()
  const [confirm, setConfirm] = useState<'restart' | 'stop' | null>(null)
  const p = path.progress
  const args = { skillId: path.skill.id, level }

  if (!p) {
    return (
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-[radial-gradient(120%_140%_at_0%_0%,#E8F6FA_0%,#EEE9FB_60%,#FDF0EC_100%)] p-5 sm:flex-row sm:items-center sm:p-6">
        <span className="flex size-14 flex-none items-center justify-center rounded-2xl bg-card shadow-sm">
          <Flag className="size-7 text-teach" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="text-lg font-bold">Start learning {path.skill.name} here</h2>
          <p className="text-sm text-muted-foreground">
            We save this roadmap for you. Tick off each step as you go; your progress and finished roadmaps show on your profile.
          </p>
        </div>
        <Button
          size="lg"
          className="flex-none sm:w-auto sm:px-6"
          disabled={starting.isLoading}
          onClick={async (e) => {
            const el = e.currentTarget
            try {
              await start(args).unwrap()
              burstFrom(el)
              toast.success(`Your ${path.skill.name} roadmap has started. Step 1 is waiting.`)
            } catch (err) {
              toast.error(errorMessage(err))
            }
          }}
        >
          {starting.isLoading ? 'Starting…' : 'Start this roadmap'}
        </Button>
      </section>
    )
  }

  const finished = Boolean(p.completedAt)
  const next = p.nextStep >= 0 ? path.roadmap[p.nextStep] : null
  return (
    <section
      className={cn(
        'flex flex-col gap-4 rounded-2xl border p-5 sm:p-6',
        finished ? 'border-[#C9A24B]/50 bg-[radial-gradient(120%_140%_at_0%_0%,#FFF7E0_0%,#FFFFFF_70%)]' : 'border-border bg-card',
      )}
      aria-labelledby="progress-title"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className={cn('flex size-14 flex-none items-center justify-center rounded-2xl', finished ? 'bg-[#C9A24B]/15' : 'bg-teach-bg')}>
          {finished ? <Trophy className="size-7 text-[#B08A2E]" aria-hidden /> : <SkillLogo name={path.skill.name} className="size-7" />}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 id="progress-title" className="text-lg font-bold">
            {finished ? `You finished the ${path.skill.name} roadmap` : `${p.done} of ${p.total} steps done`}
          </h2>
          <p className="text-sm text-muted-foreground">
            {finished
              ? `Finished ${ago(p.completedAt!)}. It shows on your profile. Now prove it, and teach it to someone.`
              : next
                ? `Up next: step ${p.nextStep + 1}, ${next.title}. Started ${ago(p.startedAt)}.`
                : `Started ${ago(p.startedAt)}.`}
          </p>
        </div>
        {finished ? (
          <div className="flex flex-wrap gap-2">
            <Link to={`/skill-check?skill=${path.skill.id}`} className={buttonVariants()}>
              <BadgeCheck className="size-4" aria-hidden /> Take the {path.skill.name} Skill Check
            </Link>
          </div>
        ) : (
          next && (
            <a href={`#step-${p.nextStep}`} className={buttonVariants()}>
              Continue with step {p.nextStep + 1}
            </a>
          )
        )}
      </div>
      <ProgressBar value={p.percent} label={`${path.skill.name} roadmap progress`} />
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <button type="button" className="font-semibold text-muted-foreground underline-offset-4 hover:underline" onClick={() => setConfirm('restart')}>
          <RotateCcw className="mr-1 inline size-3.5" aria-hidden />
          Restart with today&apos;s roadmap
        </button>
        <button type="button" className="font-semibold text-muted-foreground underline-offset-4 hover:underline" onClick={() => setConfirm('stop')}>
          Stop tracking
        </button>
      </div>
      <ConfirmDialog
        open={confirm !== null}
        title={confirm === 'restart' ? 'Restart this roadmap?' : 'Stop tracking this roadmap?'}
        text={
          confirm === 'restart'
            ? 'Your ticks are cleared and you get the newest roadmap for this skill.'
            : 'Your progress is deleted and it no longer shows on your profile.'
        }
        confirmLabel={confirm === 'restart' ? 'Restart' : 'Stop tracking'}
        busy={starting.isLoading || stopping.isLoading}
        onConfirm={async () => {
          try {
            if (confirm === 'restart') await start({ ...args, restart: true }).unwrap()
            else await stop(args).unwrap()
            setConfirm(null)
          } catch (err) {
            toast.error(errorMessage(err))
          }
        }}
        onClose={() => setConfirm(null)}
      />
    </section>
  )
}

/** "Learn while you wait": an AI roadmap and checked links for one skill, with saved progress. */
export function LearnPage() {
  const skillId = Number(useParams().skillId)
  const { data: me } = useMeQuery()
  const mine = me?.skills.find((s) => s.skillId === skillId && s.type === 'learn')
  const level: SkillLevel = mine?.level ?? 'beginner'
  const { data, isLoading, isFetching, isError, error, refetch } = useLearningPathQuery({ skillId, level }, { skip: !Number.isFinite(skillId) || !me })
  const [markStep, stepState] = useMarkStepMutation()
  const [markResource] = useMarkResourceMutation()
  const name = data?.skill.name ?? mine?.name
  const p = data?.progress ?? null

  const videos = (data?.resources ?? []).filter(isVideo)
  const reading = (data?.resources ?? []).filter((r) => !isVideo(r))

  // Celebrate once when the last step is ticked while the page is open.
  const wasDone = useRef<boolean | null>(null)
  useEffect(() => {
    const now = Boolean(p?.completedAt)
    if (wasDone.current === false && now) burst(window.innerWidth / 2, window.innerHeight / 3, { colors: GOLD, count: 100 })
    wasDone.current = p ? now : null
  }, [p, p?.completedAt])

  const toggleStep = async (index: number, done: boolean) => {
    if (!data) return
    try {
      await markStep({ skillId: data.skill.id, level, index, done }).unwrap()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  const toggleResource = (r: LearningResource) =>
    p && data
      ? () => markResource({ skillId: data.skill.id, level, url: r.url, watched: !p.watched.includes(r.url) }).unwrap().catch((err) => toast.error(errorMessage(err)))
      : undefined

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={name ? `Learn ${name}` : 'Learning path'}
        back="/learn"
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
          <ProgressPanel path={data} level={level} />

          <div className="flex flex-wrap items-center gap-2">
            <SkillChip tone="learn" skill={data.skill.name}>
              {data.skill.name}
            </SkillChip>
            <SkillChip tone="neutral">Starting level: {p?.level ?? level}</SkillChip>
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
                {data.roadmap.map((step, i) => {
                  const done = p?.doneSteps.includes(i) ?? false
                  const here = p?.nextStep === i
                  return (
                    <li
                      key={step.title}
                      id={`step-${i}`}
                      className={cn('relative flex scroll-mt-24 flex-col gap-1.5 rounded-xl', here && '-m-2 bg-accent/60 p-2 ring-2 ring-primary/30')}
                    >
                      <span
                        className={cn(
                          'absolute top-0 flex size-7 items-center justify-center rounded-full text-sm font-bold',
                          here ? '-left-[45px] top-2' : '-left-[37px]',
                          done ? 'bg-success text-white' : 'bg-primary text-primary-foreground',
                        )}
                      >
                        {done ? <Check className="size-4" strokeWidth={3} aria-hidden /> : i + 1}
                      </span>
                      {here && <span className="w-fit rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">You are here</span>}
                      <span className={cn('font-semibold', done && 'text-muted-foreground line-through decoration-2')}>{step.title}</span>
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
                      <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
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
                        {p && (
                          <Button
                            size="sm"
                            variant={done ? 'outline' : 'default'}
                            disabled={stepState.isLoading}
                            aria-pressed={done}
                            onClick={() => toggleStep(i, !done)}
                          >
                            <Check className="size-4" aria-hidden />
                            {done ? 'Done' : 'Mark step done'}
                          </Button>
                        )}
                      </span>
                    </li>
                  )
                })}
              </ol>
            </Card>

            <div className="flex flex-col gap-5">
              <Card title="Watch" titleId="watch-title">
                <motion.ul variants={staggerList} initial="hidden" animate="show" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {videos.map((r) => (
                    <VideoCard key={r.url} r={r} done={p?.watched.includes(r.url)} onToggle={r.thumbnail ? toggleResource(r) : undefined} />
                  ))}
                </motion.ul>
              </Card>
              {reading.length > 0 && (
                <Card title="Read and practise" titleId="read-title">
                  <ul className="flex flex-col divide-y divide-border border-t border-border">
                    {reading.map((r) => (
                      <LinkRow key={r.url} r={r} done={p?.watched.includes(r.url)} onToggle={toggleResource(r)} />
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
