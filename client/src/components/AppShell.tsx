import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { PageSkeleton } from './PageSkeleton'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'

export function AppShell() {
  return (
    <div className="min-h-svh lg:flex lg:items-start">
      {/* Sticky in the flow (not fixed), so it spans the viewport while long pages scroll. */}
      <Sidebar />
      <main className="mx-auto w-full max-w-[960px] min-w-0 px-4 pt-4 pb-[calc(68px+24px)] lg:max-w-[calc(960px+64px)] lg:flex-1 lg:px-8 lg:pt-8 lg:pb-12">
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
      <BottomNav />
    </div>
  )
}
