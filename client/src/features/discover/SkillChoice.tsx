import type { UseFormRegisterReturn } from 'react-hook-form'
import type { MySkill } from '@/api/types'
import { cn } from '@/lib/utils'

type Props = {
  legend: string
  name: string
  options: MySkill[]
  preferred: Set<number>
  preferredNote: string
  tone: 'teach' | 'learn'
  register: UseFormRegisterReturn
}

/** A radio group drawn as chips; preferred skills (the other side wants them) come first. */
export function SkillChoice({ legend, name, options, preferred, preferredNote, tone, register }: Props) {
  const sorted = [...options].sort((a, b) => Number(preferred.has(b.skillId)) - Number(preferred.has(a.skillId)))
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {sorted.map((s) => (
          <label key={s.skillId} className="cursor-pointer">
            <input type="radio" value={s.skillId} className="peer sr-only" {...register} name={name} />
            <span
              className={cn(
                'flex min-h-11 items-center gap-1.5 rounded-full border border-input bg-card px-3.5 text-sm font-semibold transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-ring hover:bg-muted',
                tone === 'teach'
                  ? 'peer-checked:border-transparent peer-checked:bg-teach-bg peer-checked:text-teach'
                  : 'peer-checked:border-transparent peer-checked:bg-learn-bg peer-checked:text-learn',
              )}
            >
              {s.name}
              {preferred.has(s.skillId) && <span className="font-normal text-muted-foreground">· {preferredNote}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
