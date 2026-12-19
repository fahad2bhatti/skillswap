import { useSaved } from '@/lib/saved'
import { SearchX, UsersRound, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMeQuery } from '@/api/authApi'
import { useMatchesQuery } from '@/api/swapsApi'
import type { Match } from '@/api/types'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { Button, buttonVariants } from '@/components/ui/button'
import { CircleSuggestions } from '@/features/circles/CircleSection'
import { MatchCard } from '@/features/discover/MatchCard'
import { staggerList } from '@/lib/motion'

type Kind = 'all' | 'mutual' | 'uni' | 'saved'
const LEVELS = ['beginner', 'intermediate', 'advanced'] as const

function Select({ id, label, value, onChange, children }: { id: string; label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 min-w-0 rounded-[10px] border border-input bg-card px-3 pr-8 text-[15px] font-medium outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
      >
        {children}
      </select>
    </div>
  )
}

const matchesText = (m: Match, q: string) =>
  [m.user.name, m.user.university ?? '', m.user.city ?? '', ...m.theyTeach.map((s) => s.name), ...m.iTeach.map((s) => s.name)]
    .join(' ')
    .toLowerCase()
    .includes(q)

export function DiscoverPage() {
  const { data: me } = useMeQuery()
  const { data: matches, isLoading, isError, error, refetch } = useMatchesQuery(undefined, { refetchOnMountOrArgChange: 30 })
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') ?? '').trim().toLowerCase()
  const [skill, setSkill] = useState('')
  const [level, setLevel] = useState('')
  const [kind, setKind] = useState<Kind>('all')

  const all = matches ?? []
  const saved = useSaved(me?.id)
  const firstLearn = me?.skills.find((s) => s.type === 'learn')
  const skillOptions = [...new Set(all.flatMap((m) => m.theyTeach.map((s) => s.name)))].sort()
  const shown = all.filter(
    (m) =>
      (!q || matchesText(m, q)) &&
      (!skill || m.theyTeach.some((s) => s.name === skill)) &&
      (!level || m.theyTeach.some((s) => s.level === level && (!skill || s.name === skill))) &&
      (kind === 'all' ||
        (kind === 'saved' ? saved.includes(m.user.id) : kind === 'mutual' ? m.mutual : Boolean(me?.university) && m.user.university === me?.university)),
  )
  const filtered = Boolean(q || skill || level || kind !== 'all')
  const reset = () => {
    setSkill('')
    setLevel('')
    setKind('all')
    if (q) setParams({}, { replace: true })
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Discover matches" subtitle="Developers whose skills complement yours. Fit shows overlap, not a guarantee." />

      <CircleSuggestions />

      <div role="group" aria-label="Filter matches" className="flex flex-wrap items-center gap-2">
        <Select id="f-skill" label="Skill they teach" value={skill} onChange={setSkill}>
          <option value="">Any skill</option>
          {skillOptions.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Select id="f-level" label="Their experience level" value={level} onChange={setLevel}>
          <option value="">Any level</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {l.charAt(0).toUpperCase() + l.slice(1)}
            </option>
          ))}
        </Select>
        <Select id="f-kind" label="Match type" value={kind} onChange={(v) => setKind(v as Kind)}>
          <option value="all">All matches</option>
          <option value="mutual">Mutual only</option>
          <option value="uni">Same university</option>
          <option value="saved">Saved ♥{saved.length ? ` (${saved.length})` : ''}</option>
        </Select>
        {q && (
          <button
            type="button"
            onClick={() => setParams({}, { replace: true })}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent px-3 text-sm font-semibold text-teach outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            “{params.get('q')}”
            <X className="size-4" aria-hidden />
            <span className="sr-only">Clear search</span>
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading matches">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : all.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="No matches yet"
          text="Nobody teaches what you want or wants what you teach right now. Start learning on your own with an AI learning path, or add more skills to widen the net."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {firstLearn && (
                <Link to={`/learn/${firstLearn.skillId}`} className={buttonVariants()}>
                  Learning path for {firstLearn.name}
                </Link>
              )}
              <Link to="/profile/skills" className={buttonVariants({ variant: 'outline' })}>
                Edit my skills
              </Link>
            </div>
          }
        />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={kind === 'saved' && saved.length === 0 ? 'Nobody saved yet' : kind === 'uni' && !me?.university ? 'Add your university first' : 'Nobody fits these filters'}
          text={
            kind === 'saved' && saved.length === 0
              ? 'Tap the heart on a match card to keep people you like here.'
              : kind === 'uni' && !me?.university
                ? 'Your profile has no university, so we cannot match on it.'
                : `${all.length} people match you overall.`
          }
          action={
            <Button variant="outline" onClick={reset}>
              Show all matches
            </Button>
          }
        />
      ) : (
        <>
          {filtered && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              Showing {shown.length} of {all.length}
            </p>
          )}
          <motion.ul
            key={`${q}|${skill}|${level}|${kind}`}
            variants={staggerList}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
          >
            {shown.map((m) => (
              <MatchCard key={m.user.id} match={m} />
            ))}
          </motion.ul>
        </>
      )}
    </div>
  )
}
