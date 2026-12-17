import type { Dashboard } from '@/api/types'
import { Card } from '@/components/Card'
import { MatchRing } from '@/components/MatchRing'
import { SkillChip } from '@/components/SkillChip'
import { plural, sessions } from '@/lib/format'

/** Plan progress across active swaps: confirmed sessions out of every session promised. */
export function GoalProgress({ data }: { data: Dashboard }) {
  const running = data.activeSwaps.filter((s) => s.status === 'active')
  const promised = running.reduce((n, s) => n + 2 * s.progress.sessionsEach, 0)
  const done = running.reduce((n, s) => n + s.progress.iGave + s.progress.theyGave, 0)
  const percent = promised ? Math.round((100 * done) / promised) : 0
  const owe = data.ledger.youOwe

  return (
    <Card title="Goal progress" titleId="goal-title">
      <div className="flex items-center gap-5">
        <MatchRing value={percent} label="Goal progress" size={112} />
        <div className="flex flex-col gap-1.5">
          <p className="font-semibold">{promised ? `${done} of ${sessions(promised)} done` : 'No active plan yet'}</p>
          <p className="text-sm text-muted-foreground">{plural(running.length, 'exchange')} active</p>
          {owe > 0 ? (
            <SkillChip tone="warn" className="w-fit">You owe {sessions(owe)}</SkillChip>
          ) : running.length > 0 ? (
            <SkillChip tone="success" className="w-fit">On track</SkillChip>
          ) : null}
        </div>
      </div>
    </Card>
  )
}
