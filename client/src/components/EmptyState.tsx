import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = { icon: LucideIcon; title: string; text: string; action?: ReactNode }

export function EmptyState({ icon: Icon, title, text, action }: Props) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-input bg-card px-6 py-8 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-accent text-teach">
        <Icon className="size-5" aria-hidden />
      </span>
      <h3 className="font-bold">{title}</h3>
      <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
