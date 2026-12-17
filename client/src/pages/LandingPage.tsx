import { ArrowLeftRight, BookOpenCheck, FileSignature, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/Logo'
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
        <header>
          <Logo />
        </header>

        <main className="grid flex-1 items-center gap-8 lg:grid-cols-2 lg:gap-16">
          <div className="flex items-center justify-center gap-4 lg:order-2" aria-hidden>
            <div className="flex aspect-[13/15] max-w-44 flex-1 flex-col items-center justify-center gap-4 rounded-2xl bg-teach-bg">
              <span className="size-12 rounded-full bg-primary" />
              <span className="font-semibold text-teach">Flutter</span>
            </div>
            <ArrowLeftRight className="size-10 flex-none text-primary" strokeWidth={1.75} />
            <div className="flex aspect-[13/15] max-w-44 flex-1 flex-col items-center justify-center gap-4 rounded-2xl bg-learn-bg">
              <span className="size-12 rounded-full bg-learn" />
              <span className="font-semibold text-learn">React</span>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <h1 className="text-3xl leading-tight font-bold lg:text-4xl">Trade skills. Build together.</h1>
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
                  Log in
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
