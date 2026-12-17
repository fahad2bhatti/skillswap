import { format } from 'date-fns'
import { motion } from 'motion/react'
import type { WeekCount } from '@/api/types'
import { Card } from '@/components/Card'
import { SkillChip } from '@/components/SkillChip'
import { plural } from '@/lib/format'

const W = 440
const H = 200
const PAD = { top: 10, right: 6, bottom: 28, left: 26 }

/** Confirmed sessions per week (taught + learned). This week is the dark bar. */
export function WeeklyChart({ weeks }: { weeks: WeekCount[] }) {
  const totals = weeks.map((w) => w.taught + w.learned)
  const max = Math.max(4, ...totals)
  const top = Math.ceil(max / 4) * 4
  const ticks = [0, top / 4, top / 2, (3 * top) / 4, top]
  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const slot = plotW / weeks.length
  const barW = Math.min(36, slot * 0.55)
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH
  const all = totals.reduce((a, b) => a + b, 0)
  const summary = `Confirmed sessions per week for the last 8 weeks: ${totals.join(', ')}. ${plural(all, 'session')} in total.`

  return (
    <Card title="Sessions per week" titleId="weekly-title" action={<SkillChip tone="teach">Last 8 weeks</SkillChip>}>
      {all === 0 ? (
        <p className="text-sm text-muted-foreground">No confirmed sessions yet. Each session you teach or learn shows up here once it is confirmed.</p>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={summary}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--border)" />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill="var(--muted-foreground)">
                {t}
              </text>
            </g>
          ))}
          {weeks.map((w, i) => {
            const total = totals[i]!
            const x = PAD.left + i * slot + (slot - barW) / 2
            const current = i === weeks.length - 1
            return (
              <g key={w.weekStart}>
                <title>{`Week of ${format(new Date(w.weekStart), 'd MMM')}: ${w.taught} taught, ${w.learned} learned`}</title>
                {total > 0 && (
                  <motion.rect
                    x={x}
                    width={barW}
                    rx={4}
                    fill={current ? 'var(--primary)' : '#9ED3E0'}
                    initial={{ y: y(0), height: 0 }}
                    animate={{ y: y(total), height: y(0) - y(total) }}
                    transition={{ duration: 0.3, ease: 'easeOut', delay: i * 0.03 }}
                  />
                )}
                <text x={x + barW / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--muted-foreground)">
                  {format(new Date(w.weekStart), 'd MMM')}
                </text>
              </g>
            )
          })}
        </svg>
      )}
    </Card>
  )
}
