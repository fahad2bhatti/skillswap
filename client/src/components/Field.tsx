import { AnimatePresence, motion } from 'motion/react'
import type { ComponentProps } from 'react'
import { AnimatedCheck } from '@/components/AnimatedCheck'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Props = ComponentProps<typeof Input> & { id: string; label: string; error?: string; valid?: boolean }

/** Label + input + inline error, wired for screen readers. `valid` shows a green tick the moment the value is right. */
export function Field({ id, label, error, valid, className, ...input }: Props) {
  const ok = valid && !error
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={ok ? `pr-11 border-success/60 ${className ?? ''}` : className}
          {...input}
        />
        <AnimatePresence>
          {ok && (
            <motion.span
              key="ok"
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: 'spring', damping: 14, stiffness: 400 }}
              className="pointer-events-none absolute top-1/2 right-3 flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-success text-white"
            >
              <AnimatedCheck className="size-4" />
              <span className="sr-only">Looks good</span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
