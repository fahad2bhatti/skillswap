import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/cormorant-garamond/500-italic.css'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/600.css'
import '@fontsource/great-vibes/400.css'
import { format } from 'date-fns'
import { Copy, Download, Share2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useCertificateQuery } from '@/api/swapsApi'
import type { Certificate } from '@/api/types'
import { ErrorState } from '@/components/ErrorState'
import { burst, GOLD } from '@/lib/sparks'

// Paper is drawn at A4 landscape (96 dpi) and scaled to fit, so it looks the
// same on every screen and prints 1:1 on an A4 sheet.
const PAPER_W = 1123
const PAPER_H = 794

const C = {
  obsidian: '#0D0C0B',
  charcoal: '#181614',
  gold: '#C5A46D',
  deepGold: '#8A6A2F',
  softGold: '#E5D3B3',
  ivory: '#F6F1E7',
  paper: '#FBF7EE',
  ink: '#1E1B16',
  inkMuted: '#5E564A',
  muted: '#B9AE9B',
}
const serif = { fontFamily: "'Cormorant Garamond', Georgia, serif" }
const sans = { fontFamily: "'Manrope', system-ui, sans-serif" }
const script = { fontFamily: "'Great Vibes', 'Cormorant Garamond', cursive" }

function Grain() {
  return (
    <svg className="no-print pointer-events-none fixed inset-0 z-50 h-full w-full opacity-[0.22] mix-blend-overlay" aria-hidden>
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  )
}

/** Corner flourish; rotated for each corner. */
function Corner({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 80 80" width="80" height="80" className={`absolute ${className}`} aria-hidden>
      <path d="M4 76 V20 Q4 4 20 4 H76" fill="none" stroke={C.gold} strokeWidth="1.5" />
      <path d="M12 76 V26 Q12 12 26 12 H76" fill="none" stroke={C.gold} strokeWidth="0.75" />
      <circle cx="20" cy="20" r="3.5" fill={C.gold} />
      <path d="M20 30 Q30 30 30 20" fill="none" stroke={C.gold} strokeWidth="1" />
    </svg>
  )
}

/** Gold rosette seal with the logo mark in the middle. */
function Seal() {
  const points = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2
    const r = i % 2 === 0 ? 62 : 54
    return `${70 + r * Math.cos(a)},${70 + r * Math.sin(a)}`
  }).join(' ')
  return (
    <div className="relative size-[140px]" aria-hidden>
      <svg viewBox="0 0 140 140" width="140" height="140" className="absolute inset-0">
        <defs>
          <radialGradient id="seal" cx="40%" cy="35%" r="70%">
            <stop offset="0" stopColor="#F3DFAE" />
            <stop offset="0.55" stopColor={C.gold} />
            <stop offset="1" stopColor={C.deepGold} />
          </radialGradient>
          <path id="seal-text" d="M70 70 m-40 0 a40 40 0 1 1 80 0 a40 40 0 1 1 -80 0" />
        </defs>
        <polygon points={points} fill="url(#seal)" />
        <circle cx="70" cy="70" r="48" fill="none" stroke={C.paper} strokeWidth="1.2" opacity="0.8" />
        <circle cx="70" cy="70" r="30" fill={C.paper} />
        <text fontSize="8.5" letterSpacing="2.6" fill={C.ink} style={{ ...sans, fontWeight: 600 }}>
          <textPath href="#seal-text">VERIFIED SKILL EXCHANGE · SKILLSWAP ·</textPath>
        </text>
      </svg>
      <img src="/skillswap-mark.png" alt="" width={36} height={36} className="absolute top-1/2 left-1/2 size-9 -translate-x-1/2 -translate-y-1/2" />
    </div>
  )
}

function Signature({ name, role }: { name: string; role: string }) {
  return (
    <div className="flex w-[260px] flex-col items-center gap-1">
      <span className="text-[34px] leading-none" style={{ ...script, color: C.ink }}>
        {name}
      </span>
      <span className="mt-1 h-px w-full" style={{ background: C.inkMuted }} />
      <span className="text-[15px] font-semibold" style={{ ...serif, color: C.ink }}>
        {name}
      </span>
      <span className="text-[11px] tracking-[0.18em] uppercase" style={{ ...sans, color: C.inkMuted }}>
        {role}
      </span>
    </div>
  )
}

/** The certificate itself, for one of the two people in the swap. */
function Paper({ cert, who }: { cert: Certificate; who: 0 | 1 }) {
  const me = cert.people[who]
  const mentor = cert.people[who === 0 ? 1 : 0]
  const date = format(new Date(cert.completedAt), 'd MMMM yyyy')
  const number = cert.id.slice(0, 8).toUpperCase()
  const verify = `${window.location.host}/certificate/${cert.id}`

  return (
    <div
      className="certificate-paper relative overflow-hidden"
      style={{
        width: PAPER_W,
        height: PAPER_H,
        background: `radial-gradient(120% 90% at 50% 0%, #FFFDF7 0%, ${C.paper} 55%, #F3ECDD 100%)`,
        color: C.ink,
      }}
    >
      {/* Double gold frame and corner flourishes. */}
      <div className="absolute inset-[22px]" style={{ border: `2px solid ${C.gold}` }} />
      <div className="absolute inset-[32px]" style={{ border: `1px solid ${C.gold}99` }} />
      <Corner className="top-[16px] left-[16px]" />
      <Corner className="top-[16px] right-[16px] rotate-90" />
      <Corner className="right-[16px] bottom-[16px] rotate-180" />
      <Corner className="bottom-[16px] left-[16px] -rotate-90" />
      {/* Faint watermark. */}
      <img src="/skillswap-mark.png" alt="" aria-hidden className="absolute top-1/2 left-1/2 size-[420px] -translate-x-1/2 -translate-y-1/2 opacity-[0.045]" />

      <div className="relative flex h-full flex-col items-center px-[110px] pt-[64px] pb-[56px] text-center">
        <div className="flex items-center gap-2.5">
          <img src="/skillswap-mark.png" alt="" width={30} height={30} className="size-[30px]" />
          <span className="text-[13px] font-semibold tracking-[0.45em]" style={{ ...sans, color: C.inkMuted }}>
            SKILLSWAP
          </span>
        </div>

        <h1 className="mt-5 text-[64px] leading-none font-semibold tracking-[0.12em] uppercase" style={{ ...serif, color: C.ink }}>
          Certificate
        </h1>
        <p className="mt-1 text-[28px] italic" style={{ ...serif, color: C.deepGold }}>
          of Skill Exchange
        </p>

        <p className="mt-7 text-[13px] tracking-[0.3em] uppercase" style={{ ...sans, color: C.inkMuted }}>
          This is to certify that
        </p>
        <p className="mt-2 text-[72px] leading-[1.05]" style={{ ...script, color: C.deepGold }}>
          {me.name}
        </p>
        <span className="mt-1 h-px w-[520px]" style={{ background: `linear-gradient(90deg, transparent, ${C.gold}, transparent)` }} />

        <p className="mt-5 max-w-[760px] text-[23px] leading-[1.45]" style={{ ...serif, color: C.ink }}>
          has successfully learned <strong className="font-semibold">{me.learned}</strong> from{' '}
          <strong className="font-semibold">{mentor.name}</strong>, and in return taught them{' '}
          <strong className="font-semibold">{me.taught}</strong>, through {cert.sessionsEach} one-to-one sessions each way, every one
          confirmed by the learner on SkillSwap.
        </p>
        <p className="mt-3 text-[18px] italic" style={{ ...serif, color: C.inkMuted }}>
          Completed on {date}
        </p>

        <div className="mt-auto flex w-full items-end justify-between">
          <Signature name={mentor.name} role={`Mentor · ${me.learned}`} />
          <Seal />
          <Signature name="SkillSwap" role="Verified exchange" />
        </div>

        <p className="mt-5 text-[11px] tracking-[0.12em]" style={{ ...sans, color: C.inkMuted }}>
          CERTIFICATE NO. {number} · ISSUED {date.toUpperCase()} · VERIFY AT {verify.toUpperCase()}
        </p>
      </div>
    </div>
  )
}

/** Scales the fixed-size paper down to the width available. */
function FitPaper({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / PAPER_W)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={box} className="certificate-fit w-full overflow-hidden" style={{ height: PAPER_H * scale }}>
      <div
        className="certificate-scale mx-auto origin-top-left"
        style={{ width: PAPER_W, height: PAPER_H, transform: `scale(${scale})`, boxShadow: `0 40px 80px -30px #000, 0 0 0 1px ${C.gold}55` }}
      >
        {children}
      </div>
    </div>
  )
}

/** Public, shareable certificate for a completed swap. No login needed. */
export function CertificatePage() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const who: 0 | 1 = params.get('for') === '1' ? 1 : 0
  const { data: cert, isLoading, isError, error, refetch } = useCertificateQuery(id)
  const url = `${window.location.origin}/certificate/${id}${who ? '?for=1' : ''}`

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
    <div className="certificate-page relative min-h-dvh overflow-hidden" style={{ background: C.obsidian, color: C.ivory, ...sans }}>
      <Grain />
      <div
        aria-hidden
        className="no-print liquid-morph-aura pointer-events-none absolute top-24 left-1/2 h-[520px] w-[520px] opacity-30 blur-3xl"
        style={{ background: `radial-gradient(circle at 40% 40%, ${C.gold} 0%, #7A5A2A 45%, transparent 70%)` }}
      />

      <header className="no-print relative z-10 mx-auto flex max-w-[1180px] items-center justify-between px-5 py-6">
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

      <main className="relative z-10 mx-auto flex max-w-[1180px] flex-col items-center gap-6 px-5 pb-16">
        {isLoading ? (
          <div className="aspect-[1123/794] w-full animate-pulse" style={{ background: C.charcoal }} aria-label="Loading certificate" />
        ) : isError || !cert ? (
          <div className="w-full rounded-xl bg-card p-4 text-foreground">
            <ErrorState error={error} onRetry={refetch} />
          </div>
        ) : (
          <>
            <div role="group" aria-label="Whose certificate" className="no-print flex flex-wrap justify-center gap-2">
              {cert.people.map((p, i) => (
                <button
                  key={p.name}
                  type="button"
                  aria-pressed={who === i}
                  onClick={() => setParams(i ? { for: '1' } : {}, { replace: true })}
                  className="min-h-11 rounded-full px-4 text-sm font-semibold outline-none transition-colors duration-150 focus-visible:ring-2"
                  style={who === i ? { background: C.gold, color: C.obsidian } : { border: `1px solid ${C.gold}66`, color: C.ivory }}
                >
                  {p.name}
                </button>
              ))}
            </div>

            <motion.div
              key={who}
              className="w-full"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <FitPaper>
                <Paper cert={cert} who={who} />
              </FitPaper>
            </motion.div>

            <div className="no-print grid w-full max-w-[720px] grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-shimmer flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                style={{ background: C.gold, color: C.obsidian }}
              >
                <Download className="size-5" aria-hidden />
                Download PDF
              </button>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-semibold outline-none hover:bg-white/5 focus-visible:ring-2"
                style={{ border: `1px solid ${C.gold}80`, color: C.ivory }}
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
            </div>
            <p className="no-print text-center text-sm" style={{ color: C.muted }}>
              “Download PDF” opens print: choose <strong style={{ color: C.softGold }}>Save as PDF</strong>. Want to trade skills too?{' '}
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
