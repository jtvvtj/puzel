import type { ReactNode } from 'react'
import DashboardLayout from './dashboard-layout'
import { ApiKeysPage } from './agndex-dashboard'
import { BillingPage } from './billing-page'
import { DashboardPage } from './dashboard-page'
import {
  DashboardNavigationProvider,
  useDashboardNavigation,
} from './navigation'
import { ThemeProvider } from './theme-provider'

function DashboardRoute() {
  const { pathname } = useDashboardNavigation()

  let content: ReactNode = <DashboardPage />

  if (pathname === '/api-keys') {
    content = <ApiKeysPage />
  } else if (pathname === '/billing') {
    content = <BillingPage />
  } else if (pathname === '/docs' || pathname === '/settings') {
    content = null
  }

  return <DashboardLayout>{content}</DashboardLayout>
}

export default function AgndexDashboardDemo() {
  return (
    <ThemeProvider>
      <DashboardNavigationProvider>
        <DashboardRoute />
      </DashboardNavigationProvider>
    </ThemeProvider>
  )
}
