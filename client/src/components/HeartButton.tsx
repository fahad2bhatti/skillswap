import { motion, useReducedMotion } from 'motion/react'
import { useId } from 'react'
import { useMeQuery } from '@/api/authApi'
import { toggleSaved, useSaved } from '@/lib/saved'
import { burstFrom } from '@/lib/sparks'
import { cn } from '@/lib/utils'

const HEART = 'M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2 0 3.5 1.1 4.4 2.6.9-1.5 2.4-2.6 4.4-2.6 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z'

/** Save a person to your shortlist. The heart fills from the bottom like a liquid, then pops. */
export function HeartButton({ personId, name, className }: { personId: string; name: string; className?: string }) {
  const { data: me } = useMeQuery()
  const saved = useSaved(me?.id).includes(personId)
  const reduce = useReducedMotion()
  const clip = useId().replace(/:/g, '')

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from saved` : `Save ${name}`}
      title={saved ? 'Saved' : 'Save'}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        if (!me) return
        if (toggleSaved(me.id, personId)) burstFrom(e.currentTarget, { count: 18, colors: ['#FF7A6B', '#FF4D6D', '#FFB4A8'], power: 5 })
      }}
      className={cn(
        'flex size-11 flex-none items-center justify-center rounded-full outline-none transition-transform duration-150 hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring active:scale-90',
        className,
      )}
    >
      <motion.svg viewBox="0 0 24 24" className="size-6" animate={saved && !reduce ? { scale: [1, 1.3, 1] } : { scale: 1 }} transition={{ duration: 0.35, delay: 0.25 }} aria-hidden>
        <defs>
          <clipPath id={clip}>
            <path d={HEART} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clip})`}>
          {/* The liquid: a rect that rises from the bottom when saved. */}
          <motion.rect
            x="0"
            width="24"
            height="24"
            fill="#FF4D6D"
            initial={false}
            animate={{ y: saved ? 0 : 24 }}
            transition={reduce ? { duration: 0 } : { duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
          />
        </g>
        <path d={HEART} fill="none" stroke={saved ? '#FF4D6D' : 'currentColor'} strokeWidth="1.8" strokeLinejoin="round" className="text-muted-foreground" />
      </motion.svg>
    </button>
  )
}
