import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSwapsQuery } from '@/api/swapsApi'
import type { Dashboard } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { Card } from '@/components/Card'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { useSwapAction } from '@/features/swaps/useSwapAction'
import { firstName, plural } from '@/lib/format'
import { alertsFor } from './Alerts'

/** The oldest incoming request with Accept/Decline right here, then anything else waiting on me. */
export function NeedsYou({ data }: { data: Dashboard }) {
  const { data: swaps } = useSwapsQuery()
  const { act, busy, pendingAction } = useSwapAction()
  const [declining, setDeclining] = useState(false)
  const incoming = (swaps ?? []).filter((s) => s.direction === 'incoming' && s.status === 'pending')
  const request = incoming.at(-1)
  const others = alertsFor(data).filter((a) => !a.to.startsWith('/swaps?tab=incoming'))
  if (!request && others.length === 0) return null
  const name = request?.partner?.name ?? 'Someone'

  return (
    <Card title={request ? 'Pending request' : 'Needs you'} titleId="needs-title">
      {request && (
        <div className="flex flex-col gap-3">
          <Link to={`/swaps/${request.id}`} className="flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Avatar name={name} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-semibold">{name}</span>
              <span className="truncate text-sm text-muted-foreground">
                {request.theyTeach.name} for {request.iTeach.name}
              </span>
            </span>
          </Link>
          <div className="flex gap-2">
            <Button onClick={(e) => act(request.id, 'accept', 'Accepted. Read the plan and sign it.', e.currentTarget)} disabled={busy}>
              {pendingAction === 'accept' ? 'Writing the plan…' : 'Accept'}
            </Button>
            <Button variant="outline" onClick={() => setDeclining(true)} disabled={busy}>
              Decline
            </Button>
          </div>
          {incoming.length > 1 && (
            <Link to="/swaps?tab=incoming" className="text-sm font-semibold text-teach hover:underline">
              {plural(incoming.length - 1, 'more request')}
            </Link>
          )}
          <ConfirmDialog
            open={declining}
            title={`Decline ${firstName(name)}'s request?`}
            text={`${firstName(name)} will see it as declined.`}
            confirmLabel="Decline"
            busy={busy}
            onConfirm={async () => {
              if (await act(request.id, 'decline', 'Request declined.')) setDeclining(false)
            }}
            onClose={() => setDeclining(false)}
          />
        </div>
      )}
      {others.length > 0 && (
        <ul className="flex flex-col divide-y divide-border border-t border-border">
          {others.map((a) => (
            <li key={a.to + a.title}>
              <Link to={a.to} className="flex items-center gap-3 py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="flex size-9 flex-none items-center justify-center rounded-full bg-warn-bg text-warn">
                  <a.icon className="size-[18px]" aria-hidden />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">{a.title}</span>
                  <span className="text-sm text-muted-foreground">{a.text}</span>
                </span>
                <ChevronRight className="size-5 flex-none text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
