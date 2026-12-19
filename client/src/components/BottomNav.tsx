import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { NAV_ITEMS } from './nav'

export function BottomNav() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex h-[68px] border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          data-fly={to === '/swaps' ? 'swaps' : undefined}
          className={({ isActive }) =>
            cn(
              'flex flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
              isActive && 'font-bold text-teach',
            )
          }
        >
          <Icon className="size-6" strokeWidth={1.75} aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
