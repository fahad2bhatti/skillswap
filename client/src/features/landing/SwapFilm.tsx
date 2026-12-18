import { BadgeCheck, Check, FileSignature, Scale } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { AbsoluteFill, Easing, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { Avatar } from '@/components/Avatar'
import { SkillLogo } from '@/components/SkillLogo'

/** A 12-second Remotion composition: match → sign → learn → certificate. */
export const FILM = { width: 1280, height: 720, fps: 30, durationInFrames: 360 }

const INK = '#172033'
const MUTED = '#5B6478'
const TEACH = '#0E7490'
const LEARN = '#7046D8'
const card: CSSProperties = {
  background: '#fff',
  border: '1px solid #E3E7EF',
  borderRadius: 28,
  boxShadow: '0 30px 60px -30px rgb(23 32 51 / 0.35)',
}

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const fadeIn = (f: number, start: number, len = 12) => interpolate(f, [start, start + len], [0, 1], clamp)

function useSpring(delay = 0, damping = 14) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  return spring({ frame: frame - delay, fps, config: { damping } })
}

function Pill({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 16px',
        borderRadius: 999,
        background: `${color}14`,
        color,
        fontWeight: 700,
        fontSize: 22,
      }}
    >
      {children}
    </span>
  )
}

/** A scene fades out over its last 10 frames so cuts feel soft. */
function Scene({ length, children }: { length: number; children: ReactNode }) {
  const frame = useCurrentFrame()
  const out = interpolate(frame, [length - 8, length], [1, 0], clamp)
  const up = interpolate(frame, [0, 12], [18, 0], { ...clamp, easing: Easing.out(Easing.cubic) })
  return (
    <AbsoluteFill style={{ opacity: fadeIn(frame, 0, 8) * out, transform: `translateY(${up}px)`, alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </AbsoluteFill>
  )
}

function Person({ name, teaches, wants, from }: { name: string; teaches: string; wants: string; from: 'left' | 'right' }) {
  const s = useSpring(from === 'left' ? 4 : 10)
  const x = interpolate(s, [0, 1], [from === 'left' ? -420 : 420, 0])
  return (
    <div style={{ ...card, width: 400, padding: 32, display: 'flex', flexDirection: 'column', gap: 18, transform: `translateX(${x}px)`, opacity: s }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <Avatar name={name} className="size-16" />
        <span style={{ fontSize: 30, fontWeight: 700, color: INK }}>{name}</span>
      </div>
      <Pill color={TEACH}>
        <SkillLogo name={teaches} className="size-6" /> Teaches {teaches}
      </Pill>
      <Pill color={LEARN}>
        <SkillLogo name={wants} className="size-6" /> Wants {wants}
      </Pill>
    </div>
  )
}

function MatchScene() {
  const frame = useCurrentFrame()
  const pop = useSpring(34, 10)
  const spin = interpolate(frame, [30, 60], [0, 180], { ...clamp, easing: Easing.inOut(Easing.cubic) })
  return (
    <Scene length={95}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
        <Person name="Sara Ahmed" teaches="Flutter" wants="React" from="left" />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 88,
              height: 88,
              borderRadius: 999,
              background: `linear-gradient(135deg, #22C3E6, ${LEARN})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: 44,
              fontWeight: 800,
              transform: `rotate(${spin}deg)`,
            }}
          >
            ⇄
          </div>
          <span style={{ transform: `scale(${pop})`, background: '#E7F7EE', color: '#15803D', fontWeight: 800, fontSize: 24, padding: '8px 16px', borderRadius: 999 }}>
            94% fit
          </span>
        </div>
        <Person name="Hamza Khan" teaches="React" wants="Flutter" from="right" />
      </div>
    </Scene>
  )
}

function Signature({ start, color }: { start: number; color: string }) {
  const frame = useCurrentFrame()
  const drawn = interpolate(frame, [start, start + 20], [1, 0], { ...clamp, easing: Easing.out(Easing.quad) })
  return (
    <svg viewBox="0 0 220 60" width={220} height={60} aria-hidden>
      <path
        d="M6 44 C 30 6, 44 58, 68 26 S 104 10, 118 40 S 160 14, 176 30 S 204 40, 214 22"
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={drawn}
      />
    </svg>
  )
}

const PLAN = ['Widgets and layouts', 'State with Riverpod', 'Ship a small app']

function SignScene() {
  const frame = useCurrentFrame()
  const stamp = useSpring(70, 9)
  return (
    <Scene length={103}>
      <div style={{ ...card, width: 760, padding: 40, display: 'flex', flexDirection: 'column', gap: 22, position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: INK }}>
          <FileSignature size={34} color={TEACH} />
          <span style={{ fontSize: 34, fontWeight: 800 }}>Swap contract</span>
          <span style={{ marginLeft: 'auto', fontSize: 22, color: MUTED }}>AI session plan</span>
        </div>
        {PLAN.map((p, i) => (
          <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 26, color: INK, opacity: fadeIn(frame, 8 + i * 8), transform: `translateX(${interpolate(fadeIn(frame, 8 + i * 8), [0, 1], [-20, 0])}px)` }}>
            <span style={{ width: 40, height: 40, borderRadius: 999, background: TEACH, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 20 }}>{i + 1}</span>
            {p}
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, borderTop: '1px dashed #D5DAE4', paddingTop: 18 }}>
          {[
            { who: 'Sara Ahmed', at: 36, color: TEACH },
            { who: 'Hamza Khan', at: 52, color: LEARN },
          ].map((s) => (
            <div key={s.who} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <Signature start={s.at} color={s.color} />
              <span style={{ fontSize: 20, color: MUTED }}>{s.who}</span>
            </div>
          ))}
        </div>
        <div
          style={{
            position: 'absolute',
            right: 36,
            top: 96,
            transform: `rotate(-12deg) scale(${interpolate(stamp, [0, 1], [2.2, 1])})`,
            opacity: stamp,
            border: '4px solid #15803D',
            color: '#15803D',
            borderRadius: 14,
            padding: '6px 16px',
            fontSize: 26,
            fontWeight: 900,
            letterSpacing: 2,
          }}
        >
          SIGNED BY BOTH
        </div>
      </div>
    </Scene>
  )
}

const SESSIONS = ['Sara teaches Widgets', 'Hamza teaches Hooks', 'Sara teaches Riverpod', 'Hamza teaches Next.js']

function LearnScene() {
  const frame = useCurrentFrame()
  const done = Math.min(SESSIONS.length, Math.floor(interpolate(frame, [10, 78], [0, SESSIONS.length + 0.99], clamp)))
  const pct = interpolate(frame, [10, 82], [0, 100], { ...clamp, easing: Easing.inOut(Easing.cubic) })
  const even = done === SESSIONS.length
  return (
    <Scene length={108}>
      <div style={{ display: 'flex', gap: 32, alignItems: 'stretch' }}>
        <div style={{ ...card, width: 470, padding: 32, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <span style={{ fontSize: 28, fontWeight: 800, color: INK }}>Sessions</span>
          {SESSIONS.map((s, i) => {
            const on = i < done
            return (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 24, color: on ? INK : MUTED }}>
                <span
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    border: `2px solid ${on ? '#15803D' : '#D5DAE4'}`,
                    background: on ? '#15803D' : '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {on && <Check size={22} color="#fff" strokeWidth={3} />}
                </span>
                {s}
              </div>
            )
          })}
        </div>
        <div style={{ ...card, width: 400, padding: 32, display: 'flex', flexDirection: 'column', gap: 18, justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: MUTED, fontSize: 20, fontWeight: 700, letterSpacing: 2 }}>
            <Scale size={24} color={TEACH} /> SKILL LEDGER
          </div>
          <span style={{ fontSize: 34, fontWeight: 800, color: even ? '#15803D' : done % 2 === 1 ? '#C2410C' : TEACH }}>{even ? 'All even. Nobody owes.' : done % 2 === 1 ? 'Hamza owes 1 session' : 'Balanced so far'}</span>
          <div style={{ height: 18, borderRadius: 999, background: '#E9EDF3', overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: `linear-gradient(90deg, #22C3E6, ${LEARN})` }} />
          </div>
          <span style={{ fontSize: 22, color: MUTED }}>{done} of 4 confirmed by both</span>
        </div>
      </div>
    </Scene>
  )
}

function CertificateScene() {
  const s = useSpring(2, 12)
  const seal = useSpring(18, 8)
  return (
    <Scene length={78}>
      <div
        style={{
          ...card,
          width: 720,
          padding: '44px 56px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
          border: '3px double #C9A24B',
          transform: `scale(${interpolate(s, [0, 1], [0.85, 1])})`,
          textAlign: 'center',
        }}
      >
        <span style={{ fontSize: 20, letterSpacing: 6, color: '#8A6A1F', fontWeight: 700 }}>CERTIFICATE OF SKILL EXCHANGE</span>
        <span style={{ fontSize: 46, fontWeight: 800, color: INK, fontFamily: 'Georgia, serif' }}>Sara Ahmed &amp; Hamza Khan</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 26, color: MUTED }}>
          <SkillLogo name="Flutter" className="size-7" /> Flutter ⇄ React <SkillLogo name="React" className="size-7" />
        </span>
        <div style={{ transform: `scale(${seal}) rotate(${interpolate(seal, [0, 1], [-40, 0])}deg)`, marginTop: 6 }}>
          <BadgeCheck size={72} color="#C9A24B" />
        </div>
      </div>
    </Scene>
  )
}

const CAPTIONS = [
  { from: 0, to: 91, text: '1. Match: you teach what they want' },
  { from: 91, to: 186, text: '2. Sign: an AI plan, signed by both' },
  { from: 186, to: 286, text: '3. Learn: the ledger keeps it fair' },
  { from: 286, to: 360, text: '4. Finish: a certificate you can share' },
]

export function SwapFilm() {
  const frame = useCurrentFrame()
  const caption = CAPTIONS.find((c) => frame >= c.from && frame < c.to) ?? CAPTIONS[3]
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(120% 90% at 30% 20%, #E8F6FA 0%, #EEE9FB 55%, #FDF0EC 100%)', fontFamily: 'inherit' }}>
      <Sequence durationInFrames={95}>
        <MatchScene />
      </Sequence>
      <Sequence from={87} durationInFrames={103}>
        <SignScene />
      </Sequence>
      <Sequence from={182} durationInFrames={108}>
        <LearnScene />
      </Sequence>
      <Sequence from={282} durationInFrames={78}>
        <CertificateScene />
      </Sequence>
      <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 34 }}>
        <span style={{ background: INK, color: '#fff', fontSize: 26, fontWeight: 700, padding: '10px 22px', borderRadius: 999 }}>{caption.text}</span>
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, top: 0, height: 6, width: `${(frame / 359) * 100}%`, background: `linear-gradient(90deg, #22C3E6, ${LEARN}, #FF7A6B)` }} />
    </AbsoluteFill>
  )
}
