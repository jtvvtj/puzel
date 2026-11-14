import DashboardLayout from "./dashboard-layout";
import { DashboardContent } from "./demostack-dashboard";
import { DemostacksContent } from "./demostacks-content";
import {
  DashboardNavigationProvider,
  useDashboardNavigation,
} from "./navigation";
import { ThemeProvider } from "./theme-provider";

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
