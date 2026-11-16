import type { ReactNode } from "react";
import DashboardLayout from "@reg/watermelon/astrix-dashboard/dashboard-layout";
import { ClassificationContent } from "@reg/watermelon/astrix-dashboard/astrix-dashboard";
import { DashboardContent } from "@reg/watermelon/astrix-dashboard/dashboard-content";
import {
  DashboardNavigationProvider,
  useDashboardNavigation,
} from "@reg/watermelon/astrix-dashboard/navigation";
import { ReportsContent } from "@reg/watermelon/astrix-dashboard/reports-content";
import { ThemeProvider } from "@reg/watermelon/astrix-dashboard/theme-provider";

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
