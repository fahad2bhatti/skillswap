import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { SwapListItem } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ProgressBar } from '@/components/ProgressBar'
import { SkillChip } from '@/components/SkillChip'
import { Button, buttonVariants } from '@/components/ui/button'
import { ago, firstName } from '@/lib/format'
import { StatusChip } from './StatusChip'
import { useSwapAction } from './useSwapAction'

export function SwapCard({ swap }: { swap: SwapListItem }) {
  const navigate = useNavigate()
  const { act, busy, pendingAction } = useSwapAction()
  const [confirm, setConfirm] = useState<'decline' | 'cancel' | null>(null)
  const name = swap.partner?.name ?? 'Former member'
  const first = firstName(name)
  const incomingPending = swap.status === 'pending' && swap.direction === 'incoming'
  const outgoingPending = swap.status === 'pending' && swap.direction === 'outgoing'

  const accept = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (await act(swap.id, 'accept', `Accepted. Your contract with ${first} is ready to sign.`, e.currentTarget)) navigate(`/swaps/${swap.id}`)
  }
  const close = async () => {
    const action = confirm!
    const ok = await act(swap.id, action, action === 'decline' ? `Declined ${first}'s request.` : 'Request cancelled.')
    if (ok) setConfirm(null)
  }

  return (
    <motion.li layout transition={{ duration: 0.2, ease: 'easeOut' }} className="lift flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <Avatar name={name} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Link to={`/swaps/${swap.id}`} className="-my-3 truncate py-3 font-bold outline-none hover:text-teach focus-visible:underline">
            {name}
          </Link>
          <span className="text-sm text-muted-foreground">{ago(swap.createdAt)}</span>
        </div>
        <StatusChip status={swap.status} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        <SkillChip tone="learn" skill={swap.theyTeach.name}>They teach {swap.theyTeach.name}</SkillChip>
        <SkillChip tone="teach" skill={swap.iTeach.name}>You teach {swap.iTeach.name}</SkillChip>
        <SkillChip tone="neutral">{swap.sessionsEach} sessions each</SkillChip>
      </div>

      {swap.message && swap.status === 'pending' && <p className="text-sm text-muted-foreground">“{swap.message}”</p>}

      {(swap.status === 'active' || swap.status === 'completed') && (
        <div className="flex flex-col gap-1.5">
          <ProgressBar value={swap.progress.percent} label={`Progress with ${name}`} />
          <span className="text-sm text-muted-foreground tabular-nums">
            {swap.progress.percent}% · you gave {swap.progress.iGave}/{swap.sessionsEach}, they gave {swap.progress.theyGave}/{swap.sessionsEach}
          </span>
        </div>
      )}

      {incomingPending ? (
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={accept} disabled={busy}>
            {pendingAction === 'accept' ? 'Writing the plan…' : 'Accept'}
          </Button>
          <Button variant="destructive" onClick={() => setConfirm('decline')} disabled={busy}>
            Decline
          </Button>
        </div>
      ) : outgoingPending ? (
        <div className="grid grid-cols-2 gap-2">
          <Link to={`/swaps/${swap.id}`} className={buttonVariants({ variant: 'outline' })}>
            Open
          </Link>
          <Button variant="destructive" onClick={() => setConfirm('cancel')} disabled={busy}>
            Cancel request
          </Button>
        </div>
      ) : (
        <Link to={`/swaps/${swap.id}`} className={buttonVariants({ variant: 'outline' })}>
          Open swap
        </Link>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title={confirm === 'decline' ? `Decline ${first}'s request?` : `Cancel your request to ${first}?`}
        text={confirm === 'decline' ? `${first} will see it as declined. You can still match again later.` : 'The request will be withdrawn. You can send a new one later.'}
        confirmLabel={confirm === 'decline' ? 'Decline' : 'Cancel request'}
        busy={busy}
        onConfirm={close}
        onClose={() => setConfirm(null)}
      />
    </motion.li>
  )
}
