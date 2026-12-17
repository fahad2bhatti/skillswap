import { cn } from '@/lib/utils'

// Flat illustrated avatars, drawn the same way as the design files: background,
// shirt, neck, face and one of three hair styles. Colors come from a hash of the
// name, so the same person always looks the same and nobody needs to upload a photo.

const BACKGROUNDS = ['#FBEBD3', '#DDF1E7', '#E8E3F7', '#E6EAF1', '#E3F3F7', '#FDECEA']
const SKIN = ['#F1CFB3', '#E0B08A', '#C58C64', '#9C6A48']
const HAIR = ['#172033', '#2B2F3A', '#4A3426']
const SHIRTS = ['#5333B8', '#0B6B4D', '#172033', '#0E7490', '#8A4B06', '#33405A']

// Names in our seed data and common Pakistani names that usually go with long hair in the design.
const LONG_HAIR = new Set([
  'sara', 'ayesha', 'aisha', 'zainab', 'fatima', 'maryam', 'hira', 'aiman', 'noor', 'mahnoor', 'iqra', 'areeba',
  'sana', 'laiba', 'komal', 'esha', 'amna', 'hafsa', 'khadija', 'mehwish', 'rabia', 'saba', 'zara', 'anum', 'alina',
])

function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

const pick = <T,>(list: T[], h: number, shift: number) => list[(h >>> shift) % list.length]!

export function Avatar({ name, className }: { name: string; className?: string }) {
  const h = hash(name.trim().toLowerCase())
  const first = name.trim().split(/\s+/)[0]?.toLowerCase() ?? ''
  const style = LONG_HAIR.has(first) ? 'long' : h % 3 === 0 ? 'cap' : 'short'
  const bg = pick(BACKGROUNDS, h, 1)
  const skin = pick(SKIN, h, 4)
  const hair = pick(HAIR, h, 7)
  const shirt = pick(SHIRTS, h, 10)

  return (
    <span aria-hidden className={cn('block size-11 flex-none overflow-hidden rounded-full', className)}>
      <svg viewBox="0 0 64 64" width="100%" height="100%">
        <rect width="64" height="64" fill={bg} />
        {style === 'long' && <path d="M18 28a14 14 0 0128 0v16H18z" fill={hair} />}
        <path d="M6 64c0-13 12-19 26-19s26 6 26 19z" fill={shirt} />
        <rect x="28" y="36" width="8" height="10" fill={skin} />
        <circle cx="32" cy="27" r="11" fill={skin} />
        {style === 'cap' ? (
          <path d="M21 24a11 11 0 0122 0z" fill={shirt} />
        ) : (
          <path d="M20.5 27a11.5 11.5 0 0123 0c-4-5-8-6.5-11.5-6.5S24.5 22 20.5 27z" fill={hair} />
        )}
      </svg>
    </span>
  )
}
