import { Award, MessageSquareQuote } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { PublicUser } from '@/api/types'
import { Stars } from '@/components/Stars'
import { ago } from '@/lib/format'

/** Certificates and reviews, shared by match profile and my profile. */
export function ProfileExtras({ user }: { user: PublicUser }) {
  return (
    <>
      <section aria-labelledby="certs-title" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <h2 id="certs-title" className="flex items-center gap-2 text-base font-bold">
          <Award className="size-5 text-teach" aria-hidden />
          Certificates
        </h2>
        {user.certificates.length === 0 ? (
          <p className="text-sm text-muted-foreground">No completed swaps yet. A certificate appears here after each one.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {user.certificates.map((c) => (
              <li key={c.swapId}>
                <Link
                  to={`/certificate/${c.swapId}`}
                  className="flex flex-col gap-0.5 rounded-lg py-2.5 outline-none hover:text-teach focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-semibold">
                    Taught {c.taught}, learned {c.learned}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    With {c.partner} · {ago(c.completedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="reviews-title" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <h2 id="reviews-title" className="flex items-center gap-2 text-base font-bold">
          <MessageSquareQuote className="size-5 text-teach" aria-hidden />
          Reviews
        </h2>
        {user.reviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">No reviews yet. Partners review each other after a completed swap.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {user.reviews.map((r) => (
              <li key={r.id} className="flex flex-col gap-1 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{r.reviewer.name}</span>
                  <Stars rating={r.rating} />
                </div>
                {r.comment && <p className="text-sm">{r.comment}</p>}
                <span className="text-xs text-muted-foreground">{ago(r.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
