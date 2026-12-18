import type { MySkill } from '@/api/types'
import { SkillChip } from '@/components/SkillChip'
import { LEVELS } from '@/lib/levels'

const levelLabel = (l: MySkill['level']) => LEVELS.find((x) => x.value === l)?.label

/** "Teaches" and "Wants to learn" chip lists, shared by match profile and my profile. */
export function SkillLists({ skills, highlight }: { skills: MySkill[]; highlight?: Set<number> }) {
  const teach = skills.filter((s) => s.type === 'teach')
  const learn = skills.filter((s) => s.type === 'learn')
  const list = (items: MySkill[], tone: 'teach' | 'learn', title: string) => (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted-foreground">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">None listed.</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {items.map((s) => (
            <li key={s.skillId}>
              <SkillChip tone={tone} skill={s.name} verified={s.verified} className={highlight?.has(s.skillId) ? 'ring-2 ring-current/40' : undefined}>
                {s.name}
                <span className="font-normal opacity-80">· {levelLabel(s.level)}</span>
              </SkillChip>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
  return (
    <div className="flex flex-col gap-4">
      {list(teach, 'teach', 'Teaches')}
      {list(learn, 'learn', 'Wants to learn')}
    </div>
  )
}
