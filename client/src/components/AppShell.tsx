import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { PageSkeleton } from './PageSkeleton'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

export function AppShell() {
  return (
    <div className="min-h-svh lg:flex lg:items-start">
      {/* Sticky in the flow (not fixed), so it spans the viewport while long pages scroll. */}
      <Sidebar />
      <div className="min-w-0 lg:flex-1">
        <TopBar />
        <main className="mx-auto w-full max-w-[1200px] px-4 pt-5 pb-[calc(68px+24px)] lg:px-8 lg:pt-8 lg:pb-12">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
