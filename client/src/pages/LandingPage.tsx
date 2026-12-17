import { BookOpenCheck, FileSignature, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { SwapPreview } from '@/components/SwapPreview'
import { Button, buttonVariants } from '@/components/ui/button'
import { useTryDemo } from '@/features/auth/useAuth'

const STEPS = [
  { icon: Users, title: 'Match', text: 'Find someone who teaches what you want and wants what you teach.' },
  { icon: FileSignature, title: 'Sign', text: 'Agree a session plan. Both of you sign the swap contract.' },
  { icon: BookOpenCheck, title: 'Learn', text: 'Teach, learn and confirm every session. The ledger keeps it fair.' },
]

export function LandingPage() {
  const { start, isLoading } = useTryDemo()

  return (
    <div className="min-h-svh bg-card">
      <div className="mx-auto flex min-h-svh max-w-5xl flex-col gap-10 px-6 py-8 lg:py-12">
        <header className="flex items-center justify-between gap-4">
          <Logo className="h-11" />
          <Link to="/login" className={buttonVariants({ variant: 'outline', className: 'hidden sm:inline-flex' })}>
            Sign in
          </Link>
        </header>

        <main className="grid flex-1 grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-16">
          <div className="order-last flex justify-center rounded-2xl bg-[#E8F3F6] p-4 sm:p-8">
            <SwapPreview />
          </div>

          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <h1 className="text-3xl leading-tight font-bold lg:text-5xl">Trade skills. Build together.</h1>
              <p className="text-muted-foreground">
                Your skills are your currency: teach one, learn another. Match with people who want what you know and know what you want.
                Every session is tracked, so nobody walks away owing.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Button size="lg" onClick={start} disabled={isLoading}>
                {isLoading ? 'Preparing your demo…' : 'Try Demo'}
              </Button>
              <Link to="/signup" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                Create free profile
              </Link>
              <p className="text-center text-sm text-muted-foreground">
                Already a member?{' '}
                <Link to="/login" className="font-semibold text-teach underline-offset-4 hover:underline focus-visible:underline">
                  Sign in
                </Link>
              </p>
            </div>

            <ol className="flex flex-col gap-3">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="flex items-start gap-3 rounded-xl border border-border p-3.5">
                  <span className="flex size-9 flex-none items-center justify-center rounded-lg bg-teach-bg text-teach">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="flex flex-col">
                    <span className="font-semibold">
                      {i + 1}. {title}
                    </span>
                    <span className="text-sm text-muted-foreground">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </main>
      </div>
    </div>
  )
}
