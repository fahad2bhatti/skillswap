import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/cormorant-garamond/500-italic.css'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/600.css'
import { format } from 'date-fns'
import { Copy, Share2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useCertificateQuery } from '@/api/swapsApi'
import { ErrorState } from '@/components/ErrorState'
import { burst, GOLD } from '@/lib/sparks'

// Luxury editorial palette, used only on this shareable page.
const C = {
  obsidian: '#0D0C0B',
  charcoal: '#181614',
  gold: '#C5A46D',
  softGold: '#E5D3B3',
  ivory: '#F6F1E7',
  muted: '#B9AE9B',
}
const serif = { fontFamily: "'Cormorant Garamond', Georgia, serif" }
const sans = { fontFamily: "'Manrope', system-ui, sans-serif" }

/** Film grain over the whole page: SVG turbulence noise, blended with overlay. */
function Grain() {
  return (
    <svg className="pointer-events-none fixed inset-0 z-50 h-full w-full opacity-[0.22] mix-blend-overlay" aria-hidden>
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  )
}

/** Public, shareable proof that two people completed a swap. No login needed. */
export function CertificatePage() {
  const { id = '' } = useParams()
  const { data: cert, isLoading, isError, error, refetch } = useCertificateQuery(id)
  const url = window.location.href

  // One shower of gold sparks once the certificate has landed.
  useEffect(() => {
    if (!cert) return
    const t = setTimeout(() => burst(window.innerWidth / 2, window.innerHeight * 0.3, { count: 110, colors: GOLD, power: 12 }), 650)
    return () => clearTimeout(t)
  }, [cert])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Link copied.')
    } catch {
      toast.error('Could not copy. Copy the address from your browser bar.')
    }
  }

  return (
    <div className="relative min-h-dvh overflow-hidden" style={{ background: C.obsidian, color: C.ivory, ...sans }}>
      <Grain />
      {/* Slow-morphing gold aura behind the certificate. */}
      <div
        aria-hidden
        className="liquid-morph-aura pointer-events-none absolute top-24 left-1/2 h-[520px] w-[520px] opacity-40 blur-3xl"
        style={{ background: `radial-gradient(circle at 40% 40%, ${C.gold} 0%, #7A5A2A 45%, transparent 70%)` }}
      />

      <header className="relative z-10 mx-auto flex max-w-3xl items-center justify-between px-5 py-6">
        <Link to="/" className="flex min-h-11 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2" style={{ color: C.ivory }}>
          <img src="/skillswap-mark.png" alt="" width={32} height={32} className="size-8" />
          <span className="text-2xl font-semibold" style={serif}>
            SkillSwap
          </span>
        </Link>
        <span className="text-xs tracking-[0.25em] uppercase" style={{ color: C.muted }}>
          Verified exchange
        </span>
      </header>

      <main className="relative z-10 mx-auto flex max-w-3xl flex-col items-center gap-8 px-5 pb-16">
        {isLoading ? (
          <div className="h-[560px] w-full max-w-[560px] animate-pulse rounded-t-[999px] rounded-b-[28px]" style={{ background: C.charcoal }} aria-label="Loading certificate" />
        ) : isError || !cert ? (
          <div className="w-full rounded-xl bg-card p-4 text-foreground">
            <ErrorState error={error} onRetry={refetch} />
          </div>
        ) : (
          <>
            <motion.article
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="editorial-arch relative flex w-full max-w-[560px] flex-col items-center gap-6 rounded-t-[999px] rounded-b-[28px] px-6 pt-28 pb-10 text-center sm:px-12 sm:pt-36"
              style={{
                background: `linear-gradient(180deg, #1F1C19 0%, ${C.charcoal} 55%)`,
                border: `1px solid ${C.gold}55`,
                boxShadow: `inset 0 0 0 6px ${C.charcoal}, inset 0 0 0 7px ${C.gold}33, inset 0 2px 40px ${C.gold}1f, 0 30px 60px -20px #000, 0 60px 120px -40px ${C.gold}33`,
              }}
            >
              <span className="flex size-20 items-center justify-center rounded-full" style={{ border: `1px solid ${C.gold}`, boxShadow: `0 0 0 6px ${C.charcoal}, 0 0 0 7px ${C.gold}55` }}>
                <img src="/skillswap-mark.png" alt="" width={44} height={44} className="size-11" />
              </span>

              <p className="text-xs font-semibold tracking-[0.35em] uppercase" style={{ color: C.gold }}>
                Certificate of skill exchange
              </p>

              <h1 className="text-4xl leading-tight font-medium sm:text-5xl" style={{ ...serif, color: C.ivory }}>
                {cert.people[0].name}
                <span className="block text-3xl italic sm:text-4xl" style={{ color: C.softGold }}>
                  &amp;
                </span>
                {cert.people[1].name}
              </h1>

              <svg viewBox="0 0 300 16" className="h-4 w-56" aria-hidden>
                <path className="hand-drawn-path" pathLength={1} d="M4 10 C 70 2, 140 15, 200 7 S 280 5, 296 9" fill="none" stroke={C.gold} strokeWidth="2" strokeLinecap="round" />
              </svg>

              <ul className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
                {cert.people.map((p) => (
                  <li key={p.name} className="flex flex-col gap-1 rounded-2xl px-4 py-4" style={{ background: '#ffffff08', border: `1px solid ${C.gold}26` }}>
                    <span className="text-lg" style={{ ...serif, color: C.ivory }}>
                      {p.name}
                    </span>
                    <span className="text-sm" style={{ color: C.muted }}>
                      taught <strong style={{ color: C.softGold }}>{p.taught}</strong>
                    </span>
                    <span className="text-sm" style={{ color: C.muted }}>
                      learned <strong style={{ color: C.softGold }}>{p.learned}</strong>
                    </span>
                  </li>
                ))}
              </ul>

              <p className="text-base" style={{ color: C.ivory }}>
                {cert.sessionsEach} confirmed sessions each way
                <span style={{ color: C.muted }}> · completed {format(new Date(cert.completedAt), 'd MMMM yyyy')}</span>
              </p>
              <p className="max-w-sm text-xs leading-relaxed" style={{ color: C.muted }}>
                Every session was logged by the teacher and confirmed by the learner on SkillSwap.
                <br />
                Certificate {cert.id.slice(0, 8).toUpperCase()}
              </p>
            </motion.article>

            <motion.div
              className="grid w-full max-w-[560px] grid-cols-1 gap-3 sm:grid-cols-2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.5 }}
            >
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-shimmer flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                style={{ background: C.gold, color: C.obsidian }}
              >
                <Share2 className="size-5" aria-hidden />
                Share on LinkedIn
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              <button
                type="button"
                onClick={copy}
                className="flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-semibold outline-none hover:bg-white/5 focus-visible:ring-2"
                style={{ border: `1px solid ${C.gold}80`, color: C.ivory }}
              >
                <Copy className="size-5" aria-hidden />
                Copy link
              </button>
            </motion.div>
            <p className="text-sm" style={{ color: C.muted }}>
              Want to trade skills too?{' '}
              <Link to="/" className="font-semibold underline-offset-4 hover:underline focus-visible:underline" style={{ color: C.softGold }}>
                Start on SkillSwap
              </Link>
            </p>
          </>
        )}
      </main>
    </div>
  )
}
