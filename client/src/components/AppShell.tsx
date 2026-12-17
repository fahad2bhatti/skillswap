import { Suspense } from 'react'
import { motion } from 'motion/react'
import { Outlet, useLocation } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { PageSkeleton } from './PageSkeleton'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

export function AppShell() {
  const { pathname } = useLocation()
  return (
    <div className="min-h-svh lg:flex lg:items-start">
      {/* Sticky in the flow (not fixed), so it spans the viewport while long pages scroll. */}
      <Sidebar />
      <div className="min-w-0 lg:flex-1">
        <TopBar />
        <main className="mx-auto w-full max-w-[1200px] px-4 pt-5 pb-[calc(68px+24px)] lg:px-8 lg:pt-8 lg:pb-12">
          <Suspense fallback={<PageSkeleton />}>
            {/* Each page fades up when the route changes (not on ?tab= changes). */}
            <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }}>
              <Outlet />
            </motion.div>
          </Suspense>
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
