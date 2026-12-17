import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from './Logo'
import { SwapPreview } from './SwapPreview'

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
        <p className="text-sm font-semibold tracking-wider text-teach uppercase">Reciprocal match</p>
        <p className="max-w-lg text-4xl leading-tight font-bold">You bring a skill. Someone else brings the one you need.</p>
        <SwapPreview />
      </aside>
    </div>
  )
}
