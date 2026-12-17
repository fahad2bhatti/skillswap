import { format } from 'date-fns'
import { Award, Copy, Share2 } from 'lucide-react'
import { motion } from 'motion/react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useCertificateQuery } from '@/api/swapsApi'
import { ErrorState } from '@/components/ErrorState'
import { Logo } from '@/components/Logo'
import { Skeleton } from '@/components/ui/skeleton'
import { Button, buttonVariants } from '@/components/ui/button'

/** Public, shareable proof that two people completed a swap. No login needed. */
export function CertificatePage() {
  const { id = '' } = useParams()
  const { data: cert, isLoading, isError, error, refetch } = useCertificateQuery(id)
  const url = window.location.href

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Link copied.')
    } catch {
      toast.error('Could not copy. Copy the address from your browser bar.')
    }
  }

  return (
    <div className="min-h-dvh bg-background">
      <header className="flex h-14 items-center justify-between border-b border-border bg-card px-4">
        <Link to="/" aria-label="SkillSwap home" className="flex min-h-11 items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Logo />
        </Link>
      </header>
      <main className="mx-auto flex max-w-[640px] flex-col gap-4 px-4 py-6">
        {isLoading ? (
          <Skeleton className="h-96 rounded-xl" aria-label="Loading certificate" />
        ) : isError || !cert ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : (
          <>
            <motion.article
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="flex flex-col items-center gap-4 rounded-xl border-2 border-primary/30 bg-card px-5 py-8 text-center"
            >
              <span className="flex size-14 items-center justify-center rounded-full bg-success-bg text-success">
                <Award className="size-7" aria-hidden />
              </span>
              <p className="text-sm font-semibold text-muted-foreground">Certificate of skill swap</p>
              <h1 className="text-2xl leading-tight font-bold">
                {cert.people[0].name} & {cert.people[1].name}
              </h1>
              <ul className="flex w-full flex-col gap-3 border-y border-border py-4">
                {cert.people.map((p) => (
                  <li key={p.name}>
                    <strong>{p.name}</strong> taught <span className="font-semibold text-teach">{p.taught}</span> and learned{' '}
                    <span className="font-semibold text-learn">{p.learned}</span>
                  </li>
                ))}
              </ul>
              <p className="text-muted-foreground">
                {cert.sessionsEach} confirmed sessions each way, completed on {format(new Date(cert.completedAt), 'd MMMM yyyy')}.
              </p>
              <p className="text-xs text-muted-foreground">Every session was logged by the teacher and confirmed by the learner on SkillSwap.</p>
            </motion.article>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button variant="outline" onClick={copy}>
                <Copy className="size-5" aria-hidden />
                Copy link
              </Button>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants()}
              >
                <Share2 className="size-5" aria-hidden />
                Share on LinkedIn
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>
            <p className="text-center text-sm text-muted-foreground">
              Want to trade skills too?{' '}
              <Link to="/" className="font-semibold text-teach underline-offset-4 hover:underline focus-visible:underline">
                Start on SkillSwap
              </Link>
            </p>
          </>
        )}
      </main>
    </div>
  )
}
