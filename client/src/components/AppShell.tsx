import { Outlet } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

export function AppShell() {
  return (
    <div className="min-h-svh">
      <Sidebar />
      <div className="lg:pl-60">
        <TopBar />
        <main className="mx-auto w-full max-w-[1200px] px-4 pt-5 pb-[calc(68px+24px)] lg:px-8 lg:pt-8 lg:pb-12">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
