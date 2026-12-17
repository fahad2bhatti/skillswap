import { Outlet } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'

export function AppShell() {
  return (
    <div className="min-h-svh">
      <Sidebar />
      <main className="mx-auto w-full max-w-[960px] px-4 pt-4 pb-[calc(68px+24px)] lg:pl-[calc(240px+32px)] lg:pr-8 lg:pt-8 lg:pb-12 lg:max-w-[calc(960px+240px+64px)]">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
