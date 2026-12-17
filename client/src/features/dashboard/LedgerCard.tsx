import { Scale } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Ledger, LedgerEntry, UserStats } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { CountUp } from '@/components/CountUp'
import { firstName, sessions } from '@/lib/format'
import { cn } from '@/lib/utils'

function entryLine(e: LedgerEntry) {
  if (e.balance < 0) return { text: `You owe ${firstName(e.partnerName)} ${sessions(-e.balance)}`, tone: 'text-destructive' }
  if (e.balance > 0) return { text: `${firstName(e.partnerName)} owes you ${sessions(e.balance)}`, tone: 'text-success' }
  return { text: 'Settled', tone: 'text-muted-foreground' }
}

/** Splitwise for skills: who owes whom, in confirmed sessions. */
export function LedgerCard({ ledger, stats }: { ledger: Ledger; stats?: UserStats }) {
  const { youOwe, owedToYou, entries } = ledger
  const headline =
    youOwe > 0
      ? { text: `You owe ${sessions(youOwe)}`, sub: 'Teach them back to settle up.', tone: 'text-destructive' }
      : owedToYou > 0
        ? { text: `${sessions(owedToYou)} owed to you`, sub: 'Your partners will teach these back.', tone: 'text-success' }
        : { text: 'Debt free', sub: 'Every session you received has been paid back.', tone: 'text-success' }

  return (
    <section aria-labelledby="ledger-title" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <Scale className="size-5 text-teach" aria-hidden />
        <h2 id="ledger-title" className="text-[17px] font-bold">
          Skill Ledger
        </h2>
      </div>

      <div>
        <p className={cn('text-2xl font-bold', headline.tone)}>{headline.text}</p>
        <p className="text-sm text-muted-foreground">{headline.sub}</p>
      </div>

      <dl className="grid grid-cols-2 divide-x divide-border rounded-[10px] border border-border">
        <div className="flex flex-col gap-0.5 p-3">
          <dt className="text-sm text-muted-foreground">You owe</dt>
          <dd className={cn('text-2xl font-bold tabular-nums', youOwe > 0 ? 'text-destructive' : 'text-muted-foreground')}>
            <CountUp value={youOwe} />
          </dd>
        </div>
        <div className="flex flex-col gap-0.5 p-3">
          <dt className="text-sm text-muted-foreground">Owed to you</dt>
          <dd className={cn('text-2xl font-bold tabular-nums', owedToYou > 0 ? 'text-success' : 'text-muted-foreground')}>
            <CountUp value={owedToYou} />
          </dd>
        </div>
      </dl>

      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No confirmed sessions yet. Each session your partner confirms moves one onto the ledger.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {entries.map((e) => {
            const line = entryLine(e)
            return (
              <li key={e.partnerId} className="flex items-center gap-3 py-2.5">
                <Avatar name={e.partnerName} className="size-9 text-xs" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold">{e.partnerName}</span>
                  <span className={cn('text-sm font-medium', line.tone)}>{line.text}</span>
                </div>
                <span className="text-right text-xs text-muted-foreground tabular-nums">
                  gave {e.given}
                  <br />
                  got {e.received}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {stats && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-3 text-sm text-muted-foreground">
          <span>
            Trust score <strong className="text-foreground tabular-nums">{stats.trustScore}%</strong>
          </span>
          <span>
            Reputation <strong className="text-foreground tabular-nums">{stats.reputation}</strong>
          </span>
          <Link to="/profile" className="-my-3 ml-auto inline-flex min-h-11 items-center font-semibold text-teach underline-offset-4 outline-none hover:underline focus-visible:underline">
            Your profile
          </Link>
        </p>
      )}
    </section>
  )
}
