import { ArrowLeftRight, House, Search, Sparkles, UserRound } from 'lucide-react'

/** Bottom tab bar on phones. */
export const NAV_ITEMS = [
  { to: '/home', label: 'Home', icon: House },
  { to: '/discover', label: 'Discover', icon: Search },
  { to: '/learn', label: 'Learn', icon: Sparkles },
  { to: '/swaps', label: 'Swaps', icon: ArrowLeftRight },
  { to: '/profile', label: 'Profile', icon: UserRound },
]

/** Desktop sidebar, same order as the design. `tab` matches /swaps?tab=… */
export const SIDEBAR_ITEMS: { to: string; label: string; tab?: string; badge?: string }[] = [
  { to: '/home', label: 'Dashboard' },
  { to: '/discover', label: 'Discover' },
  { to: '/learn', label: 'AI Learning Path', badge: 'AI' },
  { to: '/skill-check', label: 'AI Skill Check', badge: 'AI' },
  { to: '/profile/skills', label: 'My Skills' },
  { to: '/swaps?tab=incoming', label: 'Swap Requests', tab: 'incoming' },
  { to: '/swaps?tab=active', label: 'My Exchanges', tab: 'active' },
  { to: '/profile', label: 'Profile' },
  { to: '/settings', label: 'Settings' },
]
