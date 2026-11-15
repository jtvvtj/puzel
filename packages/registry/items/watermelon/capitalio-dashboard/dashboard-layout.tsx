import type { CSSProperties, ReactNode } from 'react'
import { DashboardSidebar } from './sidebar'
import { DashboardTopbar } from './topbar'
import { SidebarProvider } from '@reg/shadcn/sidebar/sidebar'
import './dashboard.css'

type DashboardLayoutProps = {
  children: ReactNode
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <SidebarProvider
      defaultOpen
      className="capitalio-dashboard h-svh overflow-hidden no-scrollbar"
      style={
        {
          '--sidebar-width': '15.625rem',
        } as CSSProperties
      }
    >
      <DashboardSidebar />

      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-0.5 pl-0">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background shadow-custom">
          <DashboardTopbar />
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </div>
      </main>
    </SidebarProvider>
  )
}
