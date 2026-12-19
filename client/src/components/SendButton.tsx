import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check, Send } from 'lucide-react'
import { forwardRef } from 'react'
import { Button } from '@/components/ui/button'

type State = 'idle' | 'sending' | 'sent'

/** "Send to sent": the plane takes off while sending, then the button turns into a green Sent tick. */
export const SendButton = forwardRef<HTMLButtonElement, { state: State; label: string; sentLabel?: string }>(function SendButton(
  { state, label, sentLabel = 'Sent' },
  ref,
) {
  const reduce = useReducedMotion()
  return (
    <Button
      ref={ref}
      type="submit"
      size="lg"
      disabled={state !== 'idle'}
      aria-live="polite"
      className={state === 'sent' ? 'overflow-hidden bg-success text-white disabled:opacity-100' : 'overflow-hidden disabled:opacity-90'}
    >
      <AnimatePresence mode="wait" initial={false}>
        {state === 'sent' ? (
          <motion.span key="sent" className="flex items-center gap-2" initial={reduce ? false : { y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <Check className="size-5" strokeWidth={3} aria-hidden />
            {sentLabel}
          </motion.span>
        ) : (
          <motion.span key="send" className="flex items-center gap-2" exit={reduce ? undefined : { y: -16, opacity: 0 }}>
            <motion.span
              className="inline-flex"
              animate={state === 'sending' && !reduce ? { x: [0, 6, 140], y: [0, 2, -40], rotate: [0, 0, -20], opacity: [1, 1, 0] } : { x: 0, y: 0, opacity: 1 }}
              transition={{ duration: 0.8, ease: 'easeIn', times: [0, 0.25, 1] }}
            >
              <Send className="size-4" aria-hidden />
            </motion.span>
            {state === 'sending' ? 'Sending…' : label}
          </motion.span>
        )}
      </AnimatePresence>
    </Button>
  )
})
