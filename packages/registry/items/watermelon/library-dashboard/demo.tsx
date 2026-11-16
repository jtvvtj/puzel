import DashboardLayout from '@reg/watermelon/library-dashboard/dashboard-layout';
import { DashboardContent } from '@reg/watermelon/library-dashboard/dashboard-content';
import { ThemeProvider } from '@reg/watermelon/library-dashboard/theme-provider';

export default function LibraryDashboardDemo() {
  return (
    <ThemeProvider>
      <DashboardLayout>
        <DashboardContent />
      </DashboardLayout>
    </ThemeProvider>
  );
}
