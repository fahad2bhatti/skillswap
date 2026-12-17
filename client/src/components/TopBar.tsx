import { Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMeQuery } from '@/api/authApi'
import { useDashboardQuery } from '@/api/dashboardApi'
import { Avatar } from './Avatar'
import { Logo } from './Logo'

/** Things waiting on me: incoming requests, sessions to confirm, contracts to sign. */
export function useNewCount() {
  const { data } = useDashboardQuery()
  if (!data) return 0
  const toSign = data.activeSwaps.filter((s) => s.status === 'accepted' && !s.iSigned).length
  return data.incomingRequests + data.sessionsToConfirm + toSign
}

function NewBadge() {
  const count = useNewCount()
  if (count === 0) return null
  return (
    // 44px tall hit area around the 36px pill from the design.
    <Link
      to="/home"
      className="flex min-h-11 items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`${count} new things need you`}
    >
      <span className="inline-flex min-h-9 items-center rounded-full bg-warn-bg px-3 text-sm font-semibold text-warn">
        {count} new
      </span>
    </Link>
  )
}

function MeAvatar() {
  const { data: me } = useMeQuery()
  return (
    <Link
      to="/profile"
      aria-label="Your profile"
      className="flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Avatar name={me?.name ?? 'You'} className="size-10" />
    </Link>
  )
}

/** Desktop: search, "N new" and my avatar. Phones: logo, "N new" and avatar. */
export function TopBar() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const term = q.trim()
    navigate(term ? `/discover?q=${encodeURIComponent(term)}` : '/discover')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="flex h-14 items-center gap-3 px-4 lg:hidden">
        <Link to="/home" className="mr-auto flex min-h-11 items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Logo className="h-8" />
        </Link>
        <NewBadge />
        <MeAvatar />
      </div>
      <div className="hidden h-16 items-center gap-4 px-8 lg:flex">
        <form role="search" onSubmit={submit} className="relative w-full max-w-md">
          <label htmlFor="global-search" className="sr-only">
            Search skills or people
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            id="global-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search skills or people"
            className="h-11 w-full rounded-[10px] border border-input bg-card pr-3 pl-9 text-[15px] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
          />
        </form>
        <div className="ml-auto flex items-center gap-3">
          <NewBadge />
          <MeAvatar />
        </div>
      </div>
    </header>
  )
}
