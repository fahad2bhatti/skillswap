import { BookOpenCheck, FileSignature, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { Button, buttonVariants } from '@/components/ui/button'
import type { Ledger, Match } from '@/api/types'
import { useTryDemo } from '@/features/auth/useAuth'
import { LedgerCard } from '@/features/dashboard/LedgerCard'
import { MatchCard } from '@/features/discover/MatchCard'

const STEPS = [
  { icon: Users, title: 'Match', text: 'Find someone who teaches what you want and wants what you teach.' },
  { icon: FileSignature, title: 'Sign', text: 'Agree a session plan. Both of you sign the swap contract.' },
  { icon: BookOpenCheck, title: 'Learn', text: 'Teach, learn and confirm every session. The ledger keeps it fair.' },
]

// What a Try Demo account sees: Sara's active swap and Hamza's request (server/src/services/demo.ts).
const PREVIEW_LEDGER: Ledger = {
  entries: [
    { partnerId: 'sara', partnerName: 'Sara Ahmed', given: 1, received: 2, balance: -1 },
    { partnerId: 'ayesha', partnerName: 'Ayesha Malik', given: 4, received: 4, balance: 0 },
  ],
  totalGiven: 5,
  totalReceived: 6,
  youOwe: 1,
  owedToYou: 0,
}
const PREVIEW_MATCH: Match = {
  user: { id: 'hamza', name: 'Hamza Khan', bio: null, university: 'NUST', city: 'Islamabad', isBot: true },
  score: 82,
  mutual: true,
  theyTeach: [{ id: 1, name: 'Python', level: 'advanced' }],
  iTeach: [{ id: 2, name: 'TypeScript', level: 'intermediate' }],
  suggested: null,
  reasons: ['Can teach you Python (advanced)', 'Wants to learn TypeScript, which you teach'],
  trustScore: 50,
  existingSwapId: null,
}

/** The real dashboard and Discover cards with sample data; decorative, so hidden from screen readers and not focusable. */
function ProductPreview() {
  return (
    <div aria-hidden inert className="pointer-events-none mx-auto flex w-full max-w-sm flex-col gap-3 select-none">
      <LedgerCard ledger={PREVIEW_LEDGER} />
      <ul>
        <MatchCard match={PREVIEW_MATCH} />
      </ul>
    </div>
  )
}

export function LandingPage() {
  const { start, isLoading } = useTryDemo()

  return (
    <div className="min-h-svh bg-card">
      <div className="mx-auto flex min-h-svh max-w-5xl flex-col gap-10 px-6 py-8 lg:py-12">
        <header>
          <Logo />
        </header>

        <main className="grid flex-1 items-center gap-8 lg:grid-cols-2 lg:gap-16">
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

          <ProductPreview />
        </main>
      </div>
    </div>
  )
}
