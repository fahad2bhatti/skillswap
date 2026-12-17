import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

type Props = { value: number; label: string; className?: string; tone?: 'primary' | 'learn' }

/**
 * 0–100. Fills from 0 on first paint (@starting-style) and eases to new values with a CSS
 * transition on `scale`, so the shell needs no animation library. Reduced motion is handled in index.css.
 */
export function ProgressBar({ value, label, className, tone = 'primary' }: Props) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-border', className)}
    >
      <div
        style={{ '--fill': v / 100 } as CSSProperties}
        className={cn(
          'h-full origin-left rounded-full transition-[scale] duration-300 ease-out [scale:var(--fill)_1] starting:[scale:0_1]',
          tone === 'learn' ? 'bg-learn' : 'bg-primary',
        )}
      />
    </div>
  )
}
