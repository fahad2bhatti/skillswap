import { flyTo } from '@/lib/fly'
import { Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSkillsQuery } from '@/api/profileApi'
import type { Skill, SkillLevel, SkillPick } from '@/api/types'
import { ErrorState } from '@/components/ErrorState'
import { chipTones } from '@/components/SkillChip'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { LEVELS, MAX_SKILLS } from '@/lib/levels'
import { cn } from '@/lib/utils'
import { SkillLogo } from './SkillLogo'

type Props = {
  tone: 'teach' | 'learn'
  value: SkillPick[]
  onChange: (next: SkillPick[]) => void
  /** Skills already in the other list: shown but not selectable. */
  blocked: Set<number>
  blockedNote: string
  levelLabel: string
  defaultLevel: SkillLevel
}

export function SkillPicker({ tone, value, onChange, blocked, blockedNote, levelLabel, defaultLevel }: Props) {
  const { data: skills, isLoading, isError, error, refetch } = useSkillsQuery()
  const [query, setQuery] = useState('')
  const byId = useMemo(() => new Map((skills ?? []).map((s) => [s.id, s])), [skills])
  const selected = new Set(value.map((v) => v.skillId))
  const full = value.length >= MAX_SKILLS

  const q = query.trim().toLowerCase()
  const grouped = new Map<string, Skill[]>()
  for (const s of skills ?? []) {
    if (selected.has(s.id) || (q && !s.name.toLowerCase().includes(q))) continue
    grouped.set(s.category, [...(grouped.get(s.category) ?? []), s])
  }
  const groups = [...grouped.entries()]

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading skills">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }
  if (isError) return <ErrorState error={error} onRetry={refetch} />

  const add = (id: number) => !full && onChange([...value, { skillId: id, level: defaultLevel }])
  const remove = (id: number) => onChange(value.filter((v) => v.skillId !== id))
  const setLevel = (id: number, level: SkillLevel) => onChange(value.map((v) => (v.skillId === id ? { ...v, level } : v)))

  const searchId = `${tone}-search` // the visible "Find a skill" label points here

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={searchId}>Find a skill</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            id={searchId}
            type="search"
            placeholder="e.g. React, Figma, SQL"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <section aria-labelledby={`${tone}-selected`} className="flex flex-col gap-2">
        <h2 id={`${tone}-selected`} data-fly={`picked-${tone}`} className="w-fit text-sm font-semibold text-muted-foreground">
          Selected ({value.length}/{MAX_SKILLS})
        </h2>
        {value.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing yet. Tap a skill below to add it.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card">
            {value.map(({ skillId, level }) => {
              const name = byId.get(skillId)?.name ?? 'Unknown skill'
              return (
                <li key={skillId} className="flex items-center gap-2 py-1.5 pr-1.5 pl-3">
                  <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold', chipTones[tone])}>
                    <SkillLogo name={name} className="size-4" />
                    {name}
                  </span>
                  <label className="sr-only" htmlFor={`${tone}-level-${skillId}`}>
                    {levelLabel} for {name}
                  </label>
                  <select
                    id={`${tone}-level-${skillId}`}
                    value={level}
                    onChange={(e) => setLevel(skillId, e.target.value as SkillLevel)}
                    className="ml-auto min-h-11 rounded-[10px] border border-input bg-card px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                  >
                    {LEVELS.map((l) => (
                      <option key={l.value} value={l.value}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => remove(skillId)}
                    aria-label={`Remove ${name}`}
                    className="flex size-11 items-center justify-center rounded-[10px] text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="size-5" aria-hidden />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        {full && <p className="text-sm text-warn">You can pick up to {MAX_SKILLS} skills. Remove one to add another.</p>}
      </section>

      {blocked.size > 0 && <p className="text-sm text-muted-foreground">{blockedNote}</p>}

      {groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">No skill matches “{query.trim()}”.</p>
      ) : (
        groups.map(([category, list]) => (
          <section key={category} aria-labelledby={`${tone}-cat-${category}`} className="flex flex-col gap-2">
            <h2 id={`${tone}-cat-${category}`} className="text-sm font-semibold text-muted-foreground">
              {category}
            </h2>
            <div className="flex flex-wrap gap-2">
              {list.map((s) => {
                const isBlocked = blocked.has(s.id)
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={(e) => {
                      flyTo(e.currentTarget, `picked-${tone}`)
                      add(s.id)
                    }}
                    disabled={isBlocked || full}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-secondary px-3.5 text-sm font-semibold text-secondary-foreground outline-none transition-colors duration-150 hover:bg-[#DDE3EC] focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:line-through"
                  >
                    <SkillLogo name={s.name} className="size-4" />
                    {s.name}
                    {isBlocked && <span className="sr-only"> (in your other list)</span>}
                  </button>
                )
              })}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
