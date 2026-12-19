import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Logo } from './Logo'
import { ProfileStrength } from './ProfileStrength'
import { SIDEBAR_ITEMS } from './nav'

/** Desktop navigation, as in the design: logo, plain text links, profile strength at the bottom. */
export function Sidebar() {
  const { pathname, search } = useLocation()
  const tab = new URLSearchParams(search).get('tab')

  const isActive = (item: (typeof SIDEBAR_ITEMS)[number]) => {
    const path = item.to.split('?')[0]
    if (path === '/swaps') {
      if (pathname.startsWith('/swaps/')) return item.tab === 'active'
      if (pathname !== '/swaps') return false
      return item.tab === 'incoming' ? tab === 'incoming' || !tab : tab !== 'incoming' && Boolean(tab)
    }
    if (path === '/profile') return pathname === '/profile'
    return pathname === path || pathname.startsWith(`${path}/`)
  }

  return (
    <aside className="sticky top-0 z-40 hidden h-dvh w-60 flex-none flex-col gap-8 overflow-y-auto border-r border-border bg-card px-4 py-5 lg:flex">
      <Link to="/home" className="flex min-h-11 w-fit items-center rounded-lg px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Logo />
      </Link>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {SIDEBAR_ITEMS.map((item) => {
          const active = isActive(item)
          return (
            <Link
              key={item.label}
              to={item.to}
              data-fly={item.tab === 'incoming' ? 'swaps' : undefined}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-11 items-center rounded-[10px] px-3 text-[15px] font-medium text-muted-foreground outline-none transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
                active && 'bg-accent font-semibold text-teach hover:bg-accent hover:text-teach',
              )}
            >
              {item.label}
              {item.badge && (
                <span className="ml-auto rounded-full bg-gradient-to-r from-[#22C3E6] via-[#7046D8] to-[#FF7A6B] px-2 py-0.5 text-[11px] font-bold tracking-wide text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          )
        })}
      </nav>
      <div className="mt-auto">
        <ProfileStrength />
      </div>
    </aside>
  )
}
