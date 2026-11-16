import type { ReactNode } from 'react'
import DashboardLayout from '@reg/watermelon/agndex-dashboard/dashboard-layout'
import { ApiKeysPage } from '@reg/watermelon/agndex-dashboard/agndex-dashboard'
import { BillingPage } from '@reg/watermelon/agndex-dashboard/billing-page'
import { DashboardPage } from '@reg/watermelon/agndex-dashboard/dashboard-page'
import {
  DashboardNavigationProvider,
  useDashboardNavigation,
} from '@reg/watermelon/agndex-dashboard/navigation'
import { ThemeProvider } from '@reg/watermelon/agndex-dashboard/theme-provider'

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
