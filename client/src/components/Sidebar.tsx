import { LogOut, Settings } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useLogout } from '@/features/auth/useAuth'
import { cn } from '@/lib/utils'
import { Logo } from './Logo'
import { NAV_ITEMS } from './nav'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex min-h-11 items-center gap-3 rounded-[10px] px-3 font-medium text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
    isActive && 'bg-accent font-semibold text-teach hover:bg-accent',
  )

export function Sidebar() {
  const logout = useLogout()
  return (
    <aside className="sticky top-0 z-40 hidden h-dvh w-60 flex-none flex-col gap-6 overflow-y-auto border-r border-border bg-card p-4 lg:flex">
      <div className="px-2 pt-2">
        <Logo />
      </div>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={linkClass}
          >
            <Icon className="size-5" strokeWidth={1.75} aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-1 border-t border-border pt-4">
        <NavLink to="/settings" className={linkClass}>
          <Settings className="size-5" strokeWidth={1.75} aria-hidden />
          Settings
        </NavLink>
        <button type="button" onClick={() => logout()} className={linkClass({ isActive: false })}>
          <LogOut className="size-5" strokeWidth={1.75} aria-hidden />
          Log out
        </button>
      </div>
    </aside>
  )
}
