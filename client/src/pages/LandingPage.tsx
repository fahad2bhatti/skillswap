import { ArrowLeftRight, Award, BadgeCheck, BookOpenCheck, Bot, FileSignature, Repeat2, Scale, Sparkles, Users } from 'lucide-react'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { lazy, Suspense, useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/Avatar'
import { Logo } from '@/components/Logo'
import { Magnetic } from '@/components/Magnetic'
import { ProgressBar } from '@/components/ProgressBar'
import { Reveal } from '@/components/Reveal'
import { SkillOrbit } from '@/components/SkillOrbit'
import { Splash } from '@/components/Splash'
import { SwapKnot } from '@/components/SwapKnot'
import { Button, buttonVariants } from '@/components/ui/button'
import { useTryDemo } from '@/features/auth/useAuth'
import { burstFrom } from '@/lib/sparks'

const SwapFilmPlayer = lazy(() => import('@/features/landing/SwapFilmPlayer'))

/** Loads the Remotion player only when its section scrolls near the screen. */
function SwapFilmSection() {
  const ref = useRef<HTMLElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '200px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <section ref={ref} aria-labelledby="film-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="film-title" className="text-2xl font-bold tracking-tight sm:text-3xl">
          A whole swap in 12 seconds
        </h2>
        <p className="text-muted-foreground">Match, sign, learn, finish. This is what the demo account does, start to end.</p>
      </div>
      <div className="overflow-hidden rounded-[28px] border border-border bg-secondary shadow-[0_30px_60px_-30px_rgb(23_32_51/0.35)]">
        <div className="aspect-video w-full">
          {near && (
            <Suspense fallback={null}>
              <SwapFilmPlayer />
            </Suspense>
          )}
        </div>
      </div>
    </section>
  )
}

const FEATURES = [
  {
    icon: Repeat2,
    title: 'Swap circles',
    text: 'No one swaps with you directly? Three people can: you teach one, they teach another, that person teaches you.',
    tag: 'New',
  },
  {
    icon: BadgeCheck,
    title: 'AI Skill Check',
    text: 'Pass a timed 5-question quiz the AI writes at your level and the skills you teach get a Verified badge.',
    tag: 'New',
  },
  {
    icon: Sparkles,
    title: 'AI Learning Path',
    text: 'No partner yet? AI searches the web for a roadmap, YouTube lessons and docs, and checks every link.',
    tag: 'New',
  },
  { icon: Bot, title: 'AI session plan', text: 'Pick two skills and AI drafts a fair plan: who teaches what, session by session.' },
  { icon: Scale, title: 'Skill Ledger', text: 'Every session is confirmed by both people, so the balance always shows who owes whom.' },
  { icon: Award, title: 'Shareable certificate', text: 'Finish the swap and both of you get a real certificate with a link and a PDF.' },
]

/**
 * Sticky "Book" bar: once the hero's buttons scroll away, a slim bar slides up from the bottom
 * so the demo is always one tap away.
 */
function StickyDemoBar({ watch, onStart, busy }: { watch: { current: HTMLElement | null }; onStart: () => void; busy: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const el = watch.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(el)
    return () => io.disconnect()
  }, [watch])
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', damping: 26, stiffness: 300 }}
          className="fixed inset-x-0 bottom-0 z-40 p-3 sm:bottom-4 sm:p-0"
        >
          <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-2xl border border-border bg-card/95 p-2.5 pl-4 shadow-[0_20px_50px_-20px_rgb(23_32_51/0.5)] backdrop-blur">
            <Logo className="hidden h-7 sm:block" />
            <span className="min-w-0 flex-1 text-sm font-semibold">
              <span className="sm:hidden">See a whole swap in 2 minutes</span>
              <span className="hidden sm:inline">Swap skills, keep it fair. Try it with a demo account.</span>
            </span>
            <Button className="btn-shimmer flex-none px-5" disabled={busy} onClick={(e) => { burstFrom(e.currentTarget); onStart() }}>
              {busy ? 'Preparing…' : 'Try Demo'}
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const STEPS = [
  { icon: Users, title: 'Match', text: 'Find someone who teaches what you want and wants what you teach.' },
  { icon: FileSignature, title: 'Sign', text: 'Agree a session plan. Both of you sign the swap contract.' },
  { icon: BookOpenCheck, title: 'Learn', text: 'Teach, learn and confirm every session. The ledger keeps it fair.' },
]

export function LandingPage() {
  const { start, isLoading } = useTryDemo()
  const heroCta = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const pointer = useRef({ x: 0, y: 0 })
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const sx = useSpring(px, { stiffness: 120, damping: 20 })
  const sy = useSpring(py, { stiffness: 120, damping: 20 })
  // 3D tilt of the hero panel and two depths of parallax for the floating cards.
  const rotateY = useTransform(sx, [-1, 1], [-7, 7])
  const rotateX = useTransform(sy, [-1, 1], [6, -6])
  const nearX = useTransform(sx, [-1, 1], [-18, 18])
  const nearY = useTransform(sy, [-1, 1], [-12, 12])
  const farX = useTransform(sx, [-1, 1], [10, -10])
  const farY = useTransform(sy, [-1, 1], [8, -8])

  const track = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return
    const x = (e.clientX / window.innerWidth) * 2 - 1
    const y = (e.clientY / window.innerHeight) * 2 - 1
    pointer.current = { x, y }
    px.set(x)
    py.set(y)
  }

  return (
    <div className="min-h-svh overflow-x-clip bg-card" onPointerMove={track}>
      <Splash />
      <div className="mx-auto flex min-h-svh max-w-6xl flex-col gap-10 px-6 py-8 lg:py-10">
        <header className="flex items-center justify-between gap-4">
          <Logo className="h-11" />
          <Link to="/login" className={buttonVariants({ variant: 'outline', className: 'hidden sm:inline-flex' })}>
            Sign in
          </Link>
        </header>

        <main className="grid flex-1 grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
          <motion.div
            className="flex flex-col gap-7"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut', delay: 0.15 }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <p className="w-fit rounded-full bg-accent px-3 py-1.5 text-sm font-semibold text-teach">Peer-to-peer skill exchange for developers</p>
              <a
                href="#features"
                className="group flex w-fit items-center gap-1.5 rounded-full bg-gradient-to-r from-[#22C3E6] via-[#7046D8] to-[#FF7A6B] px-3 py-1.5 text-sm font-bold text-white outline-none transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Sparkles className="size-4 transition-transform group-hover:rotate-12" aria-hidden />
                New: AI Learning Path
              </a>
            </div>
            <h1 className="text-4xl leading-[1.08] font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Trade skills.
              <br />
              Build{' '}
              <span className="relative inline-block">
                together.
                <svg viewBox="0 0 300 20" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full" aria-hidden>
                  <path
                    className="hand-drawn-path"
                    pathLength={1}
                    d="M4 14 C 60 4, 120 18, 180 9 S 270 6, 296 12"
                    fill="none"
                    stroke="url(#underline)"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="underline" x1="0" x2="1">
                      <stop offset="0" stopColor="#22C3E6" />
                      <stop offset="0.55" stopColor="#7046D8" />
                      <stop offset="1" stopColor="#FF7A6B" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Your skills are your currency. Teach what you know, learn what you need, and the Skill Ledger makes sure nobody walks away owing.
            </p>

            <div ref={heroCta} className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Magnetic className="sm:w-auto">
                <Button
                  size="lg"
                  className="btn-shimmer sm:w-auto sm:px-8"
                  disabled={isLoading}
                  onClick={(e) => {
                    burstFrom(e.currentTarget)
                    start()
                  }}
                >
                  {isLoading ? 'Preparing your demo…' : 'Try Demo'}
                </Button>
              </Magnetic>
              <Link to="/signup" className={buttonVariants({ variant: 'outline', size: 'lg', className: 'sm:w-auto sm:px-8' })}>
                Create free profile
              </Link>
            </div>
            <p className="text-sm text-muted-foreground">
              No sign-up needed for the demo. Already a member?{' '}
              <Link to="/login" className="font-semibold text-teach underline-offset-4 hover:underline focus-visible:underline">
                Sign in
              </Link>
            </p>
          </motion.div>

          <div className="[perspective:1200px]">
            <motion.div
              className="relative h-[380px] overflow-hidden rounded-[28px] border border-border bg-[radial-gradient(120%_90%_at_30%_20%,#E8F6FA_0%,#EEE9FB_55%,#FDF0EC_100%)] sm:h-[460px] lg:h-[540px]"
              style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, ease: 'easeOut', delay: 0.25 }}
            >
              <SwapKnot pointerRef={pointer} className="absolute inset-0" />
              <SkillOrbit pointerRef={pointer} className="absolute inset-0" />

              <motion.div
                style={{ x: nearX, y: nearY }}
                className="absolute top-5 left-5 z-10 flex items-center gap-3 rounded-2xl border border-border bg-card/90 p-3 transition-[scale,box-shadow] duration-200 hover:scale-105 hover:shadow-xl shadow-[0_18px_40px_-20px_rgb(23_32_51/0.35)] backdrop-blur sm:top-8 sm:left-8"
                aria-hidden
              >
                <Avatar name="Sara Ahmed" className="size-10" />
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-semibold">Sara A.</span>
                  <span className="w-fit rounded-full bg-teach-bg px-2 py-0.5 text-xs font-semibold text-teach">Teaches Flutter</span>
                </div>
                <ArrowLeftRight className="mx-1 size-5 text-primary" />
                <Avatar name="Hamza Khan" className="size-10" />
              </motion.div>

              <motion.div
                style={{ x: farX, y: farY }}
                className="absolute right-5 bottom-5 z-10 hidden w-[min(300px,calc(100%-40px))] sm:flex flex-col gap-3 rounded-2xl border border-border bg-card/90 p-4 transition-[scale,box-shadow] duration-200 hover:scale-105 hover:shadow-xl shadow-[0_18px_40px_-20px_rgb(23_32_51/0.35)] backdrop-blur sm:right-8 sm:bottom-8"
                aria-hidden
              >
                <div className="flex items-center gap-2">
                  <Scale className="size-4 text-teach" />
                  <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Skill Ledger</span>
                </div>
                <span className="font-bold text-destructive">You owe Sara 1 session</span>
                <ProgressBar value={63} label="Exchange progress" />
                <span className="text-xs text-muted-foreground">5 of 8 sessions confirmed by both</span>
              </motion.div>
            </motion.div>
          </div>
        </main>

        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <motion.li
              key={title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut', delay: 0.45 + i * 0.08 }}
              className="spot spot-lift group flex items-start gap-3 rounded-xl border border-border bg-card p-4"
            >
              <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-teach-bg text-teach transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="flex flex-col">
                <span className="font-semibold">
                  {i + 1}. {title}
                </span>
                <span className="text-sm text-muted-foreground">{text}</span>
              </span>
            </motion.li>
          ))}
        </ol>

        <Reveal>
        <section id="features" aria-labelledby="features-title" className="flex scroll-mt-6 flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="features-title" className="text-2xl font-bold tracking-tight sm:text-3xl">
              What makes a swap fair
            </h2>
            <p className="text-muted-foreground">AI does the planning and the searching. The ledger does the bookkeeping. You do the learning.</p>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text, tag }, i) => (
              <motion.li
                key={title}
                initial={reduce ? false : { opacity: 0, y: 24, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: (i % 3) * 0.08 }}
                className={`spot spot-lift group flex flex-col gap-3 rounded-2xl border p-5 ${
                  tag ? 'border-transparent bg-[radial-gradient(120%_120%_at_0%_0%,#E8F6FA_0%,#EEE9FB_60%,#FDF0EC_100%)]' : 'border-border bg-card'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#22C3E6] to-[#7046D8] text-white transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  {tag && (
                    <span className="rounded-full bg-gradient-to-r from-[#22C3E6] via-[#7046D8] to-[#FF7A6B] px-2.5 py-0.5 text-xs font-bold text-white">{tag}</span>
                  )}
                </div>
                <span className="text-lg font-bold">{title}</span>
                <span className="text-sm text-muted-foreground">{text}</span>
              </motion.li>
            ))}
          </ul>
        </section>
        </Reveal>

        <Reveal>
          <SwapFilmSection />
        </Reveal>
      </div>
      <StickyDemoBar watch={heroCta} onStart={start} busy={isLoading} />
    </div>
  )
}
