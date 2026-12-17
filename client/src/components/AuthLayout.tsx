import { ArrowLeftRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from './Avatar'
import { Logo } from './Logo'

/** Form on the left; on desktop a quiet panel on the right shows what a swap is. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh bg-card lg:grid-cols-2">
      <div className="flex flex-col px-6 py-10 lg:items-center lg:justify-center">
        <div className="flex w-full max-w-sm flex-col gap-6 lg:max-w-md">
          <Link to="/" className="flex min-h-11 w-fit items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Logo />
          </Link>
          {children}
        </div>
      </div>
      <aside className="hidden flex-col justify-center gap-6 bg-[#E8F3F6] px-14 lg:flex">
                <p className="max-w-lg text-4xl leading-tight font-bold">
          You bring a skill. Someone else brings the one you need.
        </p>
        <div className="flex max-w-lg items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <Avatar name="Hamza Raza" />
            <div className="flex flex-col gap-1">
              <span className="font-semibold">Hamza R.</span>
              <span className="w-fit rounded-full bg-teach-bg px-2.5 py-1 text-xs font-semibold text-teach">Teaches Flutter</span>
            </div>
          </div>
          <ArrowLeftRight className="size-6 text-primary" aria-hidden />
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end gap-1">
              <span className="font-semibold">Sara A.</span>
              <span className="w-fit rounded-full bg-learn-bg px-2.5 py-1 text-xs font-semibold text-learn">Teaches React</span>
            </div>
            <Avatar name="Sara Ahmed" />
          </div>
        </div>
      </aside>
    </div>
  )
}
