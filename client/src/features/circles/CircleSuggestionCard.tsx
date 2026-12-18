import { Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { errorMessage } from '@/api/baseApi'
import { useProposeCircleMutation } from '@/api/circlesApi'
import type { CircleSuggestion } from '@/api/types'
import { Button } from '@/components/ui/button'
import { burstFrom } from '@/lib/sparks'
import { cn } from '@/lib/utils'
import { CircleDiagram } from './CircleDiagram'

/** One suggested circle: the loop drawn, why it works, and one button to propose it. */
export function CircleSuggestionCard({ suggestion, className }: { suggestion: CircleSuggestion; className?: string }) {
  const navigate = useNavigate()
  const [propose, { isLoading }] = useProposeCircleMutation()
  const [me, next, last] = suggestion.members
  if (!me || !next || !last) return null

  const start = async (el: HTMLElement) => {
    try {
      const circle = await propose({ members: suggestion.members.map((m) => ({ userId: m.id, teachesSkillId: m.teaches.id })) }).unwrap()
      burstFrom(el)
      toast.success('Circle proposed. Now everyone signs.')
      navigate(`/circles/${circle.id}`)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <article className={cn('spot flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center', className)}>
      <CircleDiagram
        size="sm"
        className="max-w-[240px] flex-none"
        members={suggestion.members.map((m) => ({ name: m.name, isMe: m.id === me.id, teaches: m.teaches.name }))}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {suggestion.onlyWay && (
            <span className="flex items-center gap-1 rounded-full bg-gradient-to-r from-[#22C3E6] via-[#7046D8] to-[#FF7A6B] px-2.5 py-0.5 text-xs font-bold text-white">
              <Sparkles className="size-3" aria-hidden />
              Only way to learn {me.learns.name}
            </span>
          )}
          <span className="rounded-full bg-success-bg px-2.5 py-0.5 text-xs font-bold text-success">{suggestion.score}% fit</span>
        </div>
        <h3 className="text-lg font-bold">
          Learn {me.learns.name} through a 3-way swap
        </h3>
        <p className="text-sm text-muted-foreground">{suggestion.why}</p>
        <ol className="flex flex-col gap-1 text-sm">
          <li>
            <b>You</b> teach {me.teaches.name} to {next.name.split(' ')[0]}
          </li>
          <li>
            <b>{next.name.split(' ')[0]}</b> teaches {next.teaches.name} to {last.name.split(' ')[0]}
          </li>
          <li>
            <b>{last.name.split(' ')[0]}</b> teaches {last.teaches.name} to you
          </li>
        </ol>
        <Button className="sm:w-fit sm:px-6" disabled={isLoading} onClick={(e) => start(e.currentTarget)}>
          {isLoading ? 'Writing a plan for all three…' : 'Propose this circle'}
        </Button>
      </div>
    </article>
  )
}
