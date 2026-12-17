import { ChevronRight, FileSignature, Inbox, ListChecks } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Dashboard } from '@/api/types'
import { SkillChip } from '@/components/SkillChip'
import { firstName, plural } from '@/lib/format'

type Alert = { to: string; icon: LucideIcon; title: string; text: string; cta: string }

/** Things waiting on me: sessions to confirm, contracts to sign, incoming requests. */
export function alertsFor(data: Dashboard): Alert[] {
  const alerts: Alert[] = []
  for (const s of data.activeSwaps) {
    const who = firstName(s.partner?.name ?? 'Your partner')
    if (s.waitingForMe > 0) {
      alerts.push({
        to: `/swaps/${s.id}`,
        icon: ListChecks,
        title: `Confirm ${who}'s ${plural(s.waitingForMe, 'session')}`,
        text: 'It only counts on the ledger once you confirm.',
        cta: 'Confirm',
      })
    }
    if (s.status === 'accepted' && !s.iSigned) {
      alerts.push({ to: `/swaps/${s.id}`, icon: FileSignature, title: `Sign your contract with ${who}`, text: 'The swap starts when both of you sign.', cta: 'Sign' })
    }
  }
  if (data.incomingRequests > 0) {
    alerts.push({
      to: '/swaps?tab=incoming',
      icon: Inbox,
      title: `${plural(data.incomingRequests, 'swap request')} waiting`,
      text: 'Accept or decline so they are not left hanging.',
      cta: 'Review',
    })
  }
  return alerts
}

export function Alerts({ data }: { data: Dashboard }) {
  const alerts = alertsFor(data)
  if (alerts.length === 0) return null
  return (
    <section aria-labelledby="alerts-title" className="flex flex-col gap-3">
      <h2 id="alerts-title" className="text-base font-bold">
        Needs you
      </h2>
      <ul className="flex flex-col gap-3">
        {alerts.map((a) => (
          <li key={a.to + a.title}>
            <Link
              to={a.to}
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-3.5 outline-none transition-colors duration-150 hover:border-input focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex size-10 flex-none items-center justify-center rounded-full bg-warn-bg text-warn">
                <a.icon className="size-5" aria-hidden />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold">{a.title}</span>
                <span className="text-sm text-muted-foreground">{a.text}</span>
              </span>
              <SkillChip tone="warn" className="hidden sm:inline-flex">
                {a.cta}
              </SkillChip>
              <ChevronRight className="size-5 flex-none text-muted-foreground sm:hidden" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
