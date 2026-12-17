import { Check, FolderGit2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { errorMessage } from '@/api/baseApi'
import { useGithubImportMutation, useUpdateProfileMutation } from '@/api/profileApi'
import type { GithubImport as Result, SkillPick } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LEVELS, MAX_SKILLS } from '@/lib/levels'
import { cn } from '@/lib/utils'

type Props = {
  initialUsername: string
  teach: SkillPick[]
  onChange: (next: SkillPick[]) => void
  blocked: Set<number>
}

/** Suggests "Can teach" skills from public GitHub repos; nothing is added until the user taps a suggestion. */
export function GithubImport({ initialUsername, teach, onChange, blocked }: Props) {
  const [username, setUsername] = useState(initialUsername)
  const [result, setResult] = useState<Result | null>(null)
  const [runImport, { isLoading }] = useGithubImportMutation()
  const [saveProfile] = useUpdateProfileMutation()
  const chosen = new Set(teach.map((t) => t.skillId))

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const name = username.trim()
    if (!name) return toast.error('Enter a GitHub username.')
    try {
      setResult(await runImport(name).unwrap())
      saveProfile({ githubUsername: name }) // shown on the profile; failing here doesn't block setup
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const toggle = (skillId: number, level: SkillPick['level']) => {
    if (chosen.has(skillId)) onChange(teach.filter((t) => t.skillId !== skillId))
    else if (teach.length < MAX_SKILLS) onChange([...teach, { skillId, level }])
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5" aria-labelledby="gh-title">
      <div className="flex items-center gap-2">
        <FolderGit2 className="size-5" aria-hidden />
        <h2 id="gh-title" className="font-bold">
          Import from GitHub
        </h2>
        <span className="text-sm text-muted-foreground">optional</span>
      </div>
      <form onSubmit={onSubmit} className="flex gap-2">
        <Label htmlFor="gh-username" className="sr-only">
          GitHub username
        </Label>
        <Input
          id="gh-username"
          placeholder="GitHub username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <Button type="submit" variant="outline" disabled={isLoading}>
          {isLoading ? 'Reading…' : 'Import'}
        </Button>
      </form>

      {result && result.suggestions.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No skills found in {result.repos} public repos. Pick them from the list below.
        </p>
      )}
      {result && result.suggestions.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">
            From {result.repos} public repos. Tap to add to what you can teach:
          </p>
          <div className="flex flex-wrap gap-2">
            {result.suggestions.map((s) => {
              const on = chosen.has(s.skillId)
              const levelLabel = LEVELS.find((l) => l.value === s.level)?.label
              return (
                <button
                  key={s.skillId}
                  type="button"
                  aria-pressed={on}
                  disabled={blocked.has(s.skillId)}
                  onClick={() => toggle(s.skillId, s.level)}
                  className={cn(
                    'flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
                    on ? 'border-transparent bg-teach-bg text-teach' : 'border-input bg-card text-foreground hover:bg-muted',
                  )}
                >
                  {on && <Check className="size-4" aria-hidden />}
                  {s.name}
                  <span className="font-normal text-muted-foreground">
                    · {levelLabel}, {s.repos} {s.repos === 1 ? 'repo' : 'repos'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
