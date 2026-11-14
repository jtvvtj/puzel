import type { ReactNode } from "react";
import DashboardLayout from "./dashboard-layout";
import { ClassificationContent } from "./astrix-dashboard";
import { DashboardContent } from "./dashboard-content";
import {
  DashboardNavigationProvider,
  useDashboardNavigation,
} from "./navigation";
import { ReportsContent } from "./reports-content";
import { ThemeProvider } from "./theme-provider";

function DashboardRoute() {
  const { pathname } = useDashboardNavigation();

  let content: ReactNode = <DashboardContent />;

  if (pathname === "/classification") {
    content = <ClassificationContent />;
  } else if (pathname === "/reports") {
    content = <ReportsContent />;
  } else if (
    pathname === "/integration" ||
    pathname === "/compliance" ||
    pathname === "/settings"
  ) {
    content = null;
  }

  return <DashboardLayout>{content}</DashboardLayout>;
}

export default function AstrixDashboardDemo() {
  return (
    <ThemeProvider>
      <DashboardNavigationProvider>
        <DashboardRoute />
      </DashboardNavigationProvider>
    </ThemeProvider>
  );
}
