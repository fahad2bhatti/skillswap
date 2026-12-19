import { BadgeCheck, Bot, Check, ChevronRight, Clock, History, Plus, RotateCcw, Search, ShieldCheck, Timer, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useMeQuery } from '@/api/authApi'
import { errorMessage } from '@/api/baseApi'
import { useSkillsQuery, useUpdateSkillsMutation } from '@/api/profileApi'
import { useSkillCheckAttemptQuery, useSkillCheckHistoryQuery, useStartSkillCheckMutation, useSubmitSkillCheckMutation } from '@/api/skillCheckApi'
import type { SkillLevel, SkillQuizResult, SkillQuizView } from '@/api/types'
import { CountUp } from '@/components/CountUp'
import { PageHeader } from '@/components/PageHeader'
import { SkillLogo } from '@/components/SkillLogo'
import { Skeleton } from '@/components/ui/skeleton'
import { Button, buttonVariants } from '@/components/ui/button'
import { ago } from '@/lib/format'
import { burst, GOLD } from '@/lib/sparks'
import { cn } from '@/lib/utils'

const SECONDS = 30

function Intro() {
  return (
    <section className="relative overflow-hidden rounded-[24px] bg-[radial-gradient(120%_120%_at_0%_0%,#EEE9FB_0%,#E8F6FA_55%,#FDF0EC_100%)] p-6 sm:p-8">
      <span className="w-fit rounded-full bg-gradient-to-r from-[#22C3E6] via-[#7046D8] to-[#FF7A6B] px-3 py-1 text-xs font-bold tracking-wide text-white">NEW · AI SKILL CHECK</span>
      <h2 className="mt-3 text-2xl font-bold lg:text-[28px]">Prove you can teach it</h2>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Anyone can say they know React. AI writes 5 fresh questions at the level you claim. Get 4 right and that skill shows a{' '}
        <BadgeCheck className="inline size-4 text-[#7046D8]" aria-hidden /> <b>Verified by AI</b> badge everywhere, and matches trust you more.
      </p>
      <ul className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {[
          { icon: Bot, text: 'New questions every attempt' },
          { icon: Timer, text: `${SECONDS} seconds per question` },
          { icon: ShieldCheck, text: 'Answers are checked on the server' },
        ].map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-2 rounded-xl bg-card/80 px-3 py-2.5 text-sm font-medium">
            <Icon className="size-4 flex-none text-teach" aria-hidden />
            {text}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Quiz({ quiz, onDone }: { quiz: SkillQuizView; onDone: (r: SkillQuizResult) => void }) {
  const [submit, { isLoading }] = useSubmitSkillCheckMutation()
  const [answers, setAnswers] = useState<number[]>(() => quiz.questions.map(() => -1))
  const [at, setAt] = useState(0)
  const [left, setLeft] = useState(SECONDS)
  const sent = useRef(false)
  const q = quiz.questions[at]!
  const last = at === quiz.questions.length - 1

  const finish = async (final: number[]) => {
    if (sent.current) return
    sent.current = true
    try {
      onDone(await submit({ id: quiz.id, answers: final }).unwrap())
    } catch (err) {
      sent.current = false
      toast.error(errorMessage(err))
    }
  }
  const next = (final = answers) => {
    if (last) void finish(final)
    else {
      setAt((i) => i + 1)
      setLeft(SECONDS)
    }
  }

  // One clock per question; when it runs out the question counts as unanswered.
  useEffect(() => {
    if (left <= 0) {
      next()
      return
    }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left])

  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-7" aria-labelledby="q-title">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-semibold">
          <SkillLogo name={quiz.skill.name} className="size-5" />
          {quiz.skill.name} · {quiz.level}
        </span>
        <span className={cn('flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold tabular-nums', left <= 8 ? 'bg-destructive/10 text-destructive' : 'bg-muted')}>
          <Clock className="size-4" aria-hidden />
          {left}s
        </span>
      </div>
      {quiz.source === 'bank' && (
        <p className="rounded-[10px] bg-muted p-3 text-sm text-muted-foreground">
          The AI was busy, so these are SkillSwap&apos;s own {quiz.skill.name} questions. The check counts the same.
        </p>
      )}
      <div className="flex gap-1.5" aria-label={`Question ${at + 1} of ${quiz.questions.length}`}>
        {quiz.questions.map((_, i) => (
          <span key={i} className={cn('h-1.5 flex-1 rounded-full', i < at ? 'bg-[#7046D8]' : i === at ? 'bg-[#22C3E6]' : 'bg-muted')} />
        ))}
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full bg-gradient-to-r from-[#22C3E6] to-[#7046D8] transition-[width] duration-1000 ease-linear" style={{ width: `${(left / SECONDS) * 100}%` }} />
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={at} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }} className="flex flex-col gap-4">
          <h2 id="q-title" className="text-lg font-bold sm:text-xl">
            <span className="text-muted-foreground">Q{at + 1}.</span> {q.question}
          </h2>
          <div role="radiogroup" aria-labelledby="q-title" className="grid grid-cols-1 gap-2">
            {q.options.map((o, i) => {
              const chosen = answers[at] === i
              return (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={chosen}
                  onClick={() => setAnswers((a) => a.map((v, j) => (j === at ? i : v)))}
                  className={cn(
                    'spot flex min-h-12 items-center gap-3 rounded-xl border px-4 py-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                    chosen ? 'border-[#7046D8] bg-learn-bg font-semibold' : 'border-border hover:bg-muted',
                  )}
                >
                  <span className={cn('flex size-7 flex-none items-center justify-center rounded-full border text-sm font-bold', chosen ? 'border-[#7046D8] bg-[#7046D8] text-white' : 'border-input')}>
                    {String.fromCharCode(65 + i)}
                  </span>
                  {o}
                </button>
              )
            })}
          </div>
        </motion.div>
      </AnimatePresence>
      <Button size="lg" disabled={answers[at] === -1 || isLoading} onClick={() => next()}>
        {isLoading ? 'Checking…' : last ? 'Finish and check' : 'Next question'}
      </Button>
    </section>
  )
}

/** Passed a skill you don't list yet: one click adds it to "Can teach", so the badge shows. */
function AddToTeach({ result }: { result: SkillQuizResult }) {
  const { data: me } = useMeQuery()
  const [update, { isLoading, isSuccess }] = useUpdateSkillsMutation()
  if (!me || isSuccess) return isSuccess ? <span className="font-semibold text-success">Added. The badge is on your profile now.</span> : null
  const add = async () => {
    const keep = me.skills.filter((s) => s.skillId !== result.skill.id)
    try {
      await update({
        teach: [...keep.filter((s) => s.type === 'teach').map((s) => ({ skillId: s.skillId, level: s.level })), { skillId: result.skill.id, level: result.level }],
        learn: keep.filter((s) => s.type === 'learn').map((s) => ({ skillId: s.skillId, level: s.level })),
      }).unwrap()
      toast.success(`${result.skill.name} added to the skills you teach.`)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  return (
    <Button onClick={add} disabled={isLoading}>
      <Plus className="size-4" aria-hidden />
      {isLoading ? 'Adding…' : `Add ${result.skill.name} to skills I teach`}
    </Button>
  )
}

function Result({ result, onRetry, fromRecord }: { result: SkillQuizResult; onRetry: () => void; fromRecord?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (fromRecord || !result.passed || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    burst(r.left + r.width / 2, r.top + r.height / 2, { colors: GOLD, count: 80 })
  }, [result.passed])
  return (
    <section className="flex flex-col gap-5" aria-labelledby="result-title">
      <div className={cn('flex flex-col items-center gap-3 rounded-2xl border p-6 text-center', result.passed ? 'border-[#7046D8]/40 bg-learn-bg' : 'border-border bg-card')}>
        <motion.div ref={ref} initial={{ scale: 0.4, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', damping: 10 }}>
          {result.passed ? <BadgeCheck className="size-20 text-[#7046D8]" aria-hidden /> : <RotateCcw className="size-16 text-muted-foreground" aria-hidden />}
        </motion.div>
        <h2 id="result-title" className="text-2xl font-bold">
          {result.passed ? `${result.skill.name}: Verified by AI` : 'Not this time'}
        </h2>
        <p className="text-4xl font-bold tabular-nums">
          {result.score}/{result.total}
        </p>
        {fromRecord && (
          <p className="text-sm text-muted-foreground">
            <span className="capitalize">{result.level}</span> level · {ago(result.submittedAt)}
            {result.source === 'bank' ? ' · SkillSwap question bank' : ' · written by AI'}
          </p>
        )}
        <p className="max-w-md text-muted-foreground">
          {result.passed
            ? result.teaches
              ? 'The badge now shows on your profile and on match cards, and people who want this skill see you as verified.'
              : `You passed at ${result.level} level. Add ${result.skill.name} to the skills you teach and it shows with the Verified badge.`
            : `You need ${result.pass} right to get verified. Read the explanations below, then try again with new questions.`}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {result.passed && !result.teaches && <AddToTeach result={result} />}
          {result.passed && result.teaches ? (
            <Link to="/profile" className={buttonVariants()}>
              See it on my profile
            </Link>
          ) : null}
          <Button variant="outline" onClick={onRetry}>
            {fromRecord ? 'Back to my record' : result.passed ? 'Verify another skill' : 'Try again'}
          </Button>
        </div>
      </div>
      <ol className="flex flex-col gap-3">
        {result.review.map((r, i) => {
          const right = r.chosen === r.answer
          return (
            <li key={i} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
              <span className="flex items-start gap-2 font-semibold">
                <span className={cn('mt-0.5 flex size-6 flex-none items-center justify-center rounded-full text-white', right ? 'bg-success' : 'bg-destructive')}>
                  {right ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
                </span>
                {r.question}
              </span>
              <span className="text-sm">
                Right answer: <b>{r.options[r.answer]}</b>
                {!right && <span className="text-muted-foreground"> · You chose: {r.chosen >= 0 ? r.options[r.chosen] : 'no answer (time ran out)'}</span>}
              </span>
              {r.explanation && <span className="text-sm text-muted-foreground">{r.explanation}</span>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/** Every attempt I submitted, newest first, with a short summary on top. */
function Record({ onOpen }: { onOpen: (id: string) => void }) {
  const { data } = useSkillCheckHistoryQuery()
  if (!data || data.attempts.length === 0) return null
  const { summary } = data
  const stats = [
    { label: 'Attempts', value: summary.attempts },
    { label: 'Passed', value: summary.passed },
    { label: 'Skills verified', value: summary.skillsVerified },
    { label: 'Average score', value: summary.averageScore, suffix: '/5', decimals: 1 },
  ]
  return (
    <section id="record" aria-labelledby="record-title" className="flex scroll-mt-24 flex-col gap-3">
      <h2 id="record-title" className="flex items-center gap-2 text-[17px] font-bold">
        <History className="size-5 text-teach" aria-hidden /> Your record
      </h2>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-card p-3">
            <dt className="text-sm text-muted-foreground">{s.label}</dt>
            <dd className="text-2xl font-bold tabular-nums">
              <CountUp value={s.value} suffix={'suffix' in s ? s.suffix : ''} decimals={'decimals' in s ? s.decimals : 0} />
            </dd>
          </div>
        ))}
      </dl>
      <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {data.attempts.map((a) => (
          <li key={a.id}>
            <button
              type="button"
              onClick={() => onOpen(a.id)}
              className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left outline-none transition-colors hover:bg-muted focus-visible:bg-muted"
            >
              <SkillLogo name={a.skill.name} className="size-5 flex-none" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">{a.skill.name}</span>
                <span className="text-sm text-muted-foreground">
                  <span className="capitalize">{a.level}</span> · {ago(a.submittedAt)}
                </span>
              </span>
              <span className="font-bold tabular-nums">
                {a.score}/{a.total}
              </span>
              <span
                className={cn(
                  'w-16 flex-none rounded-full py-0.5 text-center text-xs font-bold',
                  a.passed ? 'bg-success-bg text-success' : 'bg-destructive/10 text-destructive',
                )}
              >
                {a.passed ? 'Passed' : 'Failed'}
              </span>
              <ChevronRight className="size-4 flex-none text-muted-foreground" aria-hidden />
              <span className="sr-only">Open this attempt</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** One past attempt, read-only, with the questions and what I answered. */
function PastAttempt({ id, onBack }: { id: string; onBack: () => void }) {
  const { data, isLoading, isError } = useSkillCheckAttemptQuery(id)
  if (isLoading) return <p className="text-muted-foreground" role="status">Loading the attempt…</p>
  if (isError || !data)
    return (
      <div className="flex flex-col items-start gap-3">
        <p>That attempt couldn&apos;t be loaded.</p>
        <Button variant="outline" onClick={onBack}>
          Back to my record
        </Button>
      </div>
    )
  return <Result result={data} onRetry={onBack} fromRecord />
}

export function SkillCheckPage() {
  const { data: me } = useMeQuery()
  const [params, setParams] = useSearchParams()
  const [start, { isLoading, originalArgs }] = useStartSkillCheckMutation()
  const [quiz, setQuiz] = useState<SkillQuizView | null>(null)
  // /skill-check?attempt=<id> opens a past attempt from the record.
  const attempt = params.get('attempt')
  const [result, setResult] = useState<SkillQuizResult | null>(null)
  const { data: allSkills = [] } = useSkillsQuery()
  const [q, setQ] = useState('')
  const [level, setLevel] = useState<SkillLevel>('intermediate')
  const teach = (me?.skills ?? []).filter((s) => s.type === 'teach')
  const teachIds = new Set(teach.map((s) => s.skillId))
  const others = useMemo(
    () => allSkills.filter((s) => !teachIds.has(s.id) && s.name.toLowerCase().includes(q.trim().toLowerCase())),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allSkills, q, teach.length],
  )

  const begin = async (skillId: number, pickedLevel?: SkillLevel) => {
    setResult(null)
    try {
      setQuiz(await start({ skillId, level: pickedLevel }).unwrap())
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  // /skill-check?skill=12 starts that check straight away.
  const auto = Number(params.get('skill'))
  useEffect(() => {
    if (auto && !quiz && !isLoading && me) {
      setParams({}, { replace: true })
      void begin(auto)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, me])

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="AI Skill Check" subtitle="Verify the skills you teach." back="/profile/skills" />
      {isLoading && !quiz ? (
        <section aria-busy="true" aria-label="AI is writing your quiz" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-7">
          <p className="flex items-center gap-2 font-semibold" role="status">
            <Bot className="size-5 text-teach" aria-hidden /> AI is writing 5 questions at your level…
          </p>
          <div className="flex gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-1.5 flex-1 rounded-full" />
            ))}
          </div>
          <Skeleton className="h-7 w-4/5" />
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full rounded-xl" />
          ))}
          <Skeleton className="h-12 w-full" />
        </section>
      ) : attempt ? (
        <PastAttempt
          id={attempt}
          onBack={() => {
            setParams({}, { replace: true })
            requestAnimationFrame(() => document.getElementById('record')?.scrollIntoView({ block: 'start' }))
          }}
        />
      ) : result ? (
        <Result
          result={result}
          onRetry={() => {
            setResult(null)
            setQuiz(null)
          }}
        />
      ) : quiz ? (
        <Quiz
          quiz={quiz}
          onDone={(r) => {
            setQuiz(null)
            setResult(r)
          }}
        />
      ) : (
        <>
          <Intro />
          <section aria-labelledby="pick-title" className="flex flex-col gap-3">
            <h2 id="pick-title" className="text-[17px] font-bold">
              Skills you teach
            </h2>
            {teach.length === 0 ? (
              <p className="text-muted-foreground">
                Add a skill you can teach first. <Link to="/profile/skills" className="font-semibold text-teach underline">Edit my skills</Link>
              </p>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {teach.map((s) => {
                  const loading = isLoading && originalArgs?.skillId === s.skillId
                  return (
                    <li key={s.skillId} className="spot spot-lift flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                      <span className="flex size-11 flex-none items-center justify-center rounded-lg bg-secondary">
                        <SkillLogo name={s.name} className="size-6" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="flex items-center gap-1 font-semibold">
                          {s.name}
                          {s.verified && <BadgeCheck className="size-4 text-[#7046D8]" aria-label="Verified by AI" />}
                        </span>
                        <span className={cn('text-sm text-muted-foreground', !s.verified && 'capitalize')}>{s.verified ? 'Verified by AI' : s.level}</span>
                      </span>
                      <Button size="sm" variant={s.verified ? 'outline' : 'default'} disabled={isLoading} onClick={() => begin(s.skillId)}>
                        {loading ? 'AI is writing…' : s.verified ? 'Retake' : 'Verify'}
                      </Button>
                    </li>
                  )
                })}
              </ul>
            )}
            {isLoading && <p className="text-sm text-muted-foreground" role="status">AI is writing 5 questions at your level. This takes a few seconds.</p>}
          </section>

          <Record
            onOpen={(id) => {
              setParams({ attempt: id })
              window.scrollTo({ top: 0 })
            }}
          />

          <section aria-labelledby="all-title" className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex flex-col gap-1">
                <h2 id="all-title" className="text-[17px] font-bold">
                  Any other skill
                </h2>
                <p className="text-sm text-muted-foreground">Test yourself in any of the {allSkills.length} skills. Pass, and you can add it to the skills you teach with the badge.</p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="flex items-center gap-2 text-sm font-semibold">
                  Level
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as SkillLevel)}
                    className="h-11 rounded-xl border border-border bg-card px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </label>
                <label className="relative sm:w-64">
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
            </div>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {others.map((s) => {
                const loading = isLoading && originalArgs?.skillId === s.id
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => begin(s.id, level)}
                      className="spot spot-lift flex min-h-14 w-full items-center gap-3 rounded-xl border border-border bg-card px-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                    >
                      <span className="flex size-9 flex-none items-center justify-center rounded-lg bg-secondary">
                        <SkillLogo name={s.name} className="size-5" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-semibold">{s.name}</span>
                        <span className="truncate text-sm text-muted-foreground">{loading ? 'AI is writing…' : 'Take the quiz'}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            {others.length === 0 && <p className="text-muted-foreground">No skill matches “{q}”.</p>}
          </section>
        </>
      )}
    </div>
  )
}
