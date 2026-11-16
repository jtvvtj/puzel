import DashboardLayout from "@reg/watermelon/demostack-dashboard/dashboard-layout";
import { DashboardContent } from "@reg/watermelon/demostack-dashboard/demostack-dashboard";
import { DemostacksContent } from "@reg/watermelon/demostack-dashboard/demostacks-content";
import {
  DashboardNavigationProvider,
  useDashboardNavigation,
} from "@reg/watermelon/demostack-dashboard/navigation";
import { ThemeProvider } from "@reg/watermelon/demostack-dashboard/theme-provider";

function DashboardRoute() {
  const { pathname } = useDashboardNavigation();

  return (
    <DashboardLayout>
      {pathname === "/demostacks" ? (
        <DemostacksContent />
      ) : (
        <DashboardContent />
      )}
    </DashboardLayout>
  );
}

export default function DemostackDashboardDemo() {
  return (
    <ThemeProvider>
      <DashboardNavigationProvider>
        <DashboardRoute />
      </DashboardNavigationProvider>
    </ThemeProvider>
  );
}
