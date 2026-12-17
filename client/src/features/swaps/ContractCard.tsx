import { FileSignature, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { SwapDetail } from '@/api/types'
import { AnimatedCheck } from '@/components/AnimatedCheck'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { SkillChip } from '@/components/SkillChip'
import { Button } from '@/components/ui/button'
import { firstName } from '@/lib/format'
import { PlanList } from './PlanList'
import { useSwapAction } from './useSwapAction'

function Signature({ who, signed }: { who: string; signed: boolean }) {
  return (
    <li className="flex items-center justify-between gap-2 py-2">
      <span className="font-semibold">{who}</span>
      {signed ? (
        <span className="flex items-center gap-1 text-sm font-semibold text-success">
          <AnimatedCheck />
          Signed
        </span>
      ) : (
        <span className="text-sm text-muted-foreground">Not signed yet</span>
      )}
    </li>
  )
}

/** Accepted swap: the AI/template plan both people agree to, and their signatures. */
export function ContractCard({ swap }: { swap: SwapDetail }) {
  const { act, busy, pendingAction } = useSwapAction()
  const [dialog, setDialog] = useState<'cancel' | 'regenerate' | null>(null)
  const first = firstName(swap.partner?.name ?? 'Your partner')
  const plan = swap.plan

  const regenerate = async () => {
    if (await act(swap.id, 'regenerate-plan', 'New plan ready. Both of you sign again.')) setDialog(null)
  }

  return (
    <section aria-labelledby="contract-title" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <FileSignature className="size-5 text-teach" aria-hidden />
        <h2 id="contract-title" className="text-base font-bold">
          Swap contract
        </h2>
        {plan && (plan.source === 'ai' ? <SkillChip tone="teach">AI plan</SkillChip> : <SkillChip tone="neutral">Template plan</SkillChip>)}
      </div>
      <p className="text-sm text-muted-foreground">
        {swap.sessionsEach} sessions each way. The swap starts when both of you sign, and an active swap can't be cancelled.
      </p>

      {plan && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <PlanList title={`You teach ${swap.iTeach.name}`} steps={plan.iTeach} tone="teach" />
          <PlanList title={`${first} teaches ${swap.theyTeach.name}`} steps={plan.theyTeach} tone="learn" />
        </div>
      )}

      <ul aria-label="Signatures" className="flex flex-col divide-y divide-border border-y border-border">
        <Signature who="You" signed={swap.iSigned} />
        <Signature who={first} signed={swap.theySigned} />
      </ul>

      {swap.iSigned ? (
        <p className="text-sm text-muted-foreground">
          {swap.partner?.isBot ? `Waiting for ${first} to sign. Demo partners sign within a few seconds.` : `Waiting for ${first} to sign.`}
        </p>
      ) : (
        <Button size="lg" onClick={(e) => act(swap.id, 'sign', 'Signed. The swap starts when both of you have signed.', e.currentTarget)} disabled={busy}>
          {pendingAction === 'sign' ? 'Signing…' : `Sign: I'll teach ${swap.sessionsEach} sessions of ${swap.iTeach.name}`}
        </Button>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="ghost"
          onClick={() => (swap.iSigned || swap.theySigned ? setDialog('regenerate') : regenerate())}
          disabled={busy}
        >
          <RefreshCw className="size-4" aria-hidden />
          {pendingAction === 'regenerate-plan' ? 'Writing a new plan…' : 'Regenerate plan'}
        </Button>
        <Button variant="ghost" className="text-destructive" onClick={() => setDialog('cancel')} disabled={busy}>
          Cancel swap
        </Button>
      </div>

      <ConfirmDialog
        open={dialog === 'regenerate'}
        title="Write a new plan?"
        text="Both signatures will be cleared and you both sign the new plan."
        confirmLabel="New plan"
        busy={busy}
        onConfirm={regenerate}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === 'cancel'}
        title={`Cancel the swap with ${first}?`}
        text="The contract is dropped before anyone teaches. You can match again later."
        confirmLabel="Cancel swap"
        busy={busy}
        onConfirm={async () => {
          if (await act(swap.id, 'cancel', 'Swap cancelled.')) setDialog(null)
        }}
        onClose={() => setDialog(null)}
      />
    </section>
  )
}
