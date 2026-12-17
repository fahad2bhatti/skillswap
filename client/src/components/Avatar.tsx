import { cn } from '@/lib/utils'

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('flex size-11 flex-none items-center justify-center rounded-full bg-foreground text-sm font-semibold text-white', className)}
    >
      {initials(name)}
    </span>
  )
}
