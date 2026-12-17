import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useLogout } from '@/features/auth/useAuth'

const TOTAL = 3

type Props = {
  step: number
  title: string
  subtitle?: string
  back?: string
  footer: ReactNode
  children: ReactNode
}

export function OnboardingFrame({ step, title, subtitle, back, footer, children }: Props) {
  const logout = useLogout()
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 flex-none items-center gap-1 border-b border-border bg-card px-1">
        {back ? (
          <Link
            to={back}
            aria-label="Back"
            className="flex size-12 items-center justify-center rounded-[10px] outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="size-6" aria-hidden />
          </Link>
        ) : (
          <span className="w-3" />
        )}
        <span className="flex-1 text-lg font-bold">Set up profile</span>
        <Button variant="ghost" size="sm" onClick={() => logout()}>
          Log out
        </Button>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 pt-4">
        <div className="flex items-center gap-3">
          <div
            role="progressbar"
            aria-label="Setup progress"
            aria-valuemin={1}
            aria-valuemax={TOTAL}
            aria-valuenow={step}
            className="h-2 flex-1 overflow-hidden rounded-full bg-border"
          >
            <div className="h-full origin-left rounded-full bg-primary transition-transform duration-300 ease-out" style={{ transform: `scaleX(${step / TOTAL})` }} />
          </div>
          <span className="text-sm text-muted-foreground">
            Step {step} of {TOTAL}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold">{title}</h1>
          {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
        </div>
        {children}
      </main>

      <footer className="sticky bottom-0 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-xl flex-col gap-2 px-4 py-3">{footer}</div>
      </footer>
    </div>
  )
}
