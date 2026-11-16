import DashboardLayout from '@reg/watermelon/bionis-dashboard/dashboard-layout'
import { DashboardContent } from '@reg/watermelon/bionis-dashboard/bionis-dashboard'
import { TrendsContent } from '@reg/watermelon/bionis-dashboard/trends-content'
import {
  DashboardNavigationProvider,
  useDashboardNavigation,
} from '@reg/watermelon/bionis-dashboard/navigation'
import { ThemeProvider } from '@reg/watermelon/bionis-dashboard/theme-provider'

function DashboardRoute() {
  const { pathname } = useDashboardNavigation()

  return (
    <DashboardLayout>
      {pathname === '/trends' ? <TrendsContent /> : <DashboardContent />}
    </DashboardLayout>
  )
}

export default function BionisDashboardDemo() {
  return (
    <ThemeProvider>
      <DashboardNavigationProvider>
        <DashboardRoute />
      </DashboardNavigationProvider>
    </ThemeProvider>
  )
}
