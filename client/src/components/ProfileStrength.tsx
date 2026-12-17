import { Link } from 'react-router-dom'
import { useMeQuery } from '@/api/authApi'
import type { Me } from '@/api/types'
import { ProgressBar } from './ProgressBar'

/** Each missing piece, in the order we ask for it. */
function missing(me: Me): { label: string; to: string }[] {
  const out: { label: string; to: string }[] = []
  if (!me.skills.some((s) => s.type === 'teach')) out.push({ label: 'Add a skill you teach', to: '/profile/skills' })
  if (!me.skills.some((s) => s.type === 'learn')) out.push({ label: 'Add a skill to learn', to: '/profile/skills' })
  if (!me.bio) out.push({ label: 'Add a short bio', to: '/settings' })
  if (!me.university) out.push({ label: 'Add your university', to: '/settings' })
  if (!me.city) out.push({ label: 'Add your city', to: '/settings' })
  if (!me.githubUsername) out.push({ label: 'Import your GitHub', to: '/profile/skills' })
  return out
}

const TOTAL = 6

export function ProfileStrength() {
  const { data: me } = useMeQuery()
  if (!me) return null
  const todo = missing(me)
  const percent = Math.round((100 * (TOTAL - todo.length)) / TOTAL)
  const next = todo[0]

  return (
    <section aria-labelledby="strength-title" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <h2 id="strength-title" className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        Profile strength
      </h2>
      <ProgressBar value={percent} label="Profile strength" />
      {next ? (
        <Link to={next.to} className="flex min-h-11 items-center text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:underline">
          {next.label} to reach {Math.round((100 * (TOTAL - todo.length + 1)) / TOTAL)}%
        </Link>
      ) : (
        <p className="text-sm text-success">Complete. People can trust what they see.</p>
      )}
    </section>
  )
}
