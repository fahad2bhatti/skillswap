import { ArrowLeftRight, Scale } from 'lucide-react'
import { Avatar } from './Avatar'
import { ProgressBar } from './ProgressBar'

/**
 * A static picture of the product for the landing and sign-in pages, built from
 * the same pieces as the real screens. The names match the "Try Demo" data.
 */
export function SwapPreview() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-4" aria-hidden>
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-3 sm:gap-3 sm:p-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Avatar name="Sara Ahmed" className="size-10 sm:size-12" />
          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate font-semibold">Sara A.</span>
            <span className="w-fit rounded-full bg-teach-bg px-2 py-1 text-xs font-semibold whitespace-nowrap text-teach sm:px-2.5"><span className="hidden sm:inline">Teaches </span>Flutter</span>
          </div>
        </div>
        <ArrowLeftRight className="size-5 flex-none text-primary sm:size-6" />
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="flex min-w-0 flex-col items-end gap-1">
            <span className="truncate font-semibold">Hamza K.</span>
            <span className="w-fit rounded-full bg-learn-bg px-2 py-1 text-xs font-semibold whitespace-nowrap text-learn sm:px-2.5"><span className="hidden sm:inline">Teaches </span>Python</span>
          </div>
          <Avatar name="Hamza Khan" className="size-10 sm:size-12" />
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Exchange progress</span>
        <ProgressBar value={63} label="Exchange progress" />
        <span className="text-sm text-muted-foreground">5 of 8 sessions confirmed by both</span>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
        <span className="flex size-10 flex-none items-center justify-center rounded-full bg-accent text-teach">
          <Scale className="size-5" />
        </span>
        <div className="flex flex-col">
          <span className="font-semibold text-destructive">Hamza owes Sara 1 session</span>
          <span className="text-sm text-muted-foreground">Skill Ledger: nobody walks away owing.</span>
        </div>
      </div>
    </div>
  )
}
