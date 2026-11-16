import type { ReactNode } from "react";
import DashboardLayout from "@reg/watermelon/tallie-dashboard/dashboard-layout";
import { DashboardPage } from "@reg/watermelon/tallie-dashboard/tallie-dashboard";
import {
  DashboardNavigationProvider,
  useDashboardNavigation,
} from "@reg/watermelon/tallie-dashboard/navigation";
import { ThemeProvider } from "@reg/watermelon/tallie-dashboard/theme-provider";

const blankRoutes = new Set([
  "/activity",
  "/exception",
  "/transactions",
  "/controls",
  "/audit-runs",
  "/reports",
  "/integrations",
  "/team",
  "/settings",
]);

function DashboardRoute() {
  const { pathname } = useDashboardNavigation();

  const content: ReactNode = blankRoutes.has(pathname) ? null : (
    <DashboardPage />
  );

  return <DashboardLayout>{content}</DashboardLayout>;
}

export default function TallieDashboardDemo() {
  return (
    <ThemeProvider>
      <DashboardNavigationProvider>
        <DashboardRoute />
      </DashboardNavigationProvider>
    </ThemeProvider>
  );
}
