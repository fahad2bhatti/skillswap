import { Check } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { Avatar } from '@/components/Avatar'
import { SkillLogo } from '@/components/SkillLogo'
import { cn } from '@/lib/utils'

export interface DiagramMember {
  name: string
  isMe?: boolean
  signed?: boolean
  /** Skill this person teaches the next person clockwise. */
  teaches: string
  /** Confirmed sessions taught so far, for the progress arc. */
  given?: number
}

const C = 200 // centre of the 400×400 view box
const R = 140
const COLORS = ['#22C3E6', '#7046D8', '#FF7A6B']

const point = (deg: number, r = R) => {
  const a = (deg * Math.PI) / 180
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) }
}

/** People sit at -90°, 30° and 150°: me on top, teaching flows clockwise. */
const angleOf = (i: number, n: number) => -90 + (360 / n) * i

/** Arc from one person to the next, trimmed so it starts and ends outside the avatars. */
function arcPath(i: number, n: number) {
  const from = angleOf(i, n) + 24
  const to = angleOf(i + 1, n) - 24
  const a = point(from)
  const b = point(to)
  return `M ${a.x} ${a.y} A ${R} ${R} 0 0 1 ${b.x} ${b.y}`
}

/**
 * The swap circle drawn as a loop: avatars round a ring, an arrow from each teacher to their
 * learner with the skill on it, and a dot that keeps travelling the loop. Optional progress
 * fills each arrow as sessions are confirmed.
 */
export function CircleDiagram({
  members,
  sessionsEach,
  center,
  size = 'lg',
  className,
}: {
  members: DiagramMember[]
  sessionsEach?: number
  center?: ReactNode
  size?: 'xs' | 'sm' | 'lg'
  className?: string
}) {
  const reduced = useReducedMotion()
  const n = members.length
  const big = size === 'lg'
  const tiny = size === 'xs'

  return (
    <div className={cn('relative aspect-square w-full', className)}>
      <svg viewBox="0 0 400 400" className="absolute inset-0 size-full overflow-visible" aria-hidden>
        <defs>
          {members.map((_, i) => (
            <linearGradient key={i} id={`leg-${i}`} gradientUnits="userSpaceOnUse" x1={point(angleOf(i, n)).x} y1={point(angleOf(i, n)).y} x2={point(angleOf(i + 1, n)).x} y2={point(angleOf(i + 1, n)).y}>
              <stop offset="0" stopColor={COLORS[i % 3]} />
              <stop offset="1" stopColor={COLORS[(i + 1) % 3]} />
            </linearGradient>
          ))}
          <marker id="circle-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#7046D8" />
          </marker>
        </defs>

        {/* Slow dashed halo for depth. */}
        <circle cx={C} cy={C} r={R + 34} fill="none" stroke="#7046D8" strokeOpacity="0.14" strokeWidth="1.5" strokeDasharray="3 9" className={reduced ? '' : 'circle-spin'} />
        <circle cx={C} cy={C} r={R - 46} fill="url(#leg-0)" fillOpacity="0.06" />

        {members.map((m, i) => {
          const d = arcPath(i, n)
          const share = sessionsEach ? Math.min(1, (m.given ?? 0) / sessionsEach) : 0
          return (
            <g key={i}>
              <path d={d} fill="none" stroke="#E3E7EF" strokeWidth="10" strokeLinecap="round" />
              <path d={d} fill="none" stroke={`url(#leg-${i})`} strokeWidth="10" strokeLinecap="round" strokeOpacity={sessionsEach ? 0.25 : 0.9} />
              {sessionsEach ? (
                <path
                  d={d}
                  pathLength={1}
                  fill="none"
                  stroke={`url(#leg-${i})`}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray="1"
                  strokeDashoffset={1 - share}
                  style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
                />
              ) : null}
              <path d={d} fill="none" stroke="transparent" markerEnd="url(#circle-arrow)" />
              {!reduced && (
                <circle r="6" fill="#fff" stroke={COLORS[i % 3]} strokeWidth="3">
                  <animateMotion dur="2.4s" repeatCount="indefinite" path={d} begin={`${i * 0.8}s`} />
                </circle>
              )}
            </g>
          )
        })}
      </svg>

      {/* Skill on each arrow, at the middle of the arc. */}
      {!tiny && members.map((m, i) => {
        const p = point((angleOf(i, n) + angleOf(i + 1, n)) / 2, R + (big ? 6 : 2))
        return (
          <span
            key={`skill-${i}`}
            className={cn(
              'absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full border border-border bg-card font-semibold whitespace-nowrap shadow-[0_10px_24px_-14px_rgb(23_32_51/0.5)]',
              big ? 'px-3 py-1.5 text-sm' : 'px-2 py-1 text-xs',
            )}
            style={{ left: `${(p.x / 400) * 100}%`, top: `${(p.y / 400) * 100}%` }}
          >
            <SkillLogo name={m.teaches} className={big ? 'size-4' : 'size-3.5'} />
            {m.teaches}
          </span>
        )
      })}

      {/* People at the corners. */}
      {members.map((m, i) => {
        const p = point(angleOf(i, n))
        return (
          <div
            key={`who-${i}`}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1"
            style={{ left: `${(p.x / 400) * 100}%`, top: `${(p.y / 400) * 100}%` }}
          >
            <span className="relative">
              <Avatar
                name={m.name}
                className={cn('rounded-full', tiny ? 'size-9 ring-2' : big ? 'size-16 ring-4' : 'size-11 ring-4', m.isMe ? 'ring-primary/60' : 'ring-card')}
              />
              {m.signed !== undefined && (
                <span
                  className={cn(
                    'absolute -right-1 -bottom-1 flex items-center justify-center rounded-full border-2 border-card',
                    big ? 'size-6' : 'size-5',
                    m.signed ? 'bg-success text-white' : 'bg-muted text-muted-foreground',
                  )}
                  title={m.signed ? 'Signed' : 'Not signed yet'}
                >
                  {m.signed ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : <span className="text-[10px] font-bold">…</span>}
                </span>
              )}
            </span>
            {!tiny && (
              <span className={cn('rounded-full bg-card/90 px-2 font-semibold whitespace-nowrap', big ? 'text-sm' : 'text-xs')}>
                {m.isMe ? 'You' : m.name.split(' ')[0]}
              </span>
            )}
          </div>
        )
      })}

      {center && <div className="absolute inset-[30%] flex flex-col items-center justify-center text-center">{center}</div>}
    </div>
  )
}
