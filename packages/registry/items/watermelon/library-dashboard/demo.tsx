import DashboardLayout from './dashboard-layout';
import { DashboardContent } from './dashboard-content';
import { ThemeProvider } from './theme-provider';

export default function LibraryDashboardDemo() {
  return (
    <ThemeProvider>
      <DashboardLayout>
        <DashboardContent />
      </DashboardLayout>
    </ThemeProvider>
  );
}
