import type { ReactNode } from "react";
import DashboardLayout from "@reg/watermelon/medesk-dashboard/dashboard-layout";
import { DashboardPage } from "@reg/watermelon/medesk-dashboard/medesk-dashboard";
import {
  DashboardNavigationProvider,
  useDashboardNavigation,
} from "@reg/watermelon/medesk-dashboard/navigation";
import { ThemeProvider } from "@reg/watermelon/medesk-dashboard/theme-provider";

const blankRoutes = new Set([
  "/appointment",
  "/staff",
  "/departments",
  "/resources",
  "/analytics",
  "/reports",
  "/trends",
  "/ai-assistant",
  "/smart-queries",
  "/settings",
  "/integrations",
  "/permissions",
]);

function DashboardRoute() {
  const { pathname } = useDashboardNavigation();

  const content: ReactNode = blankRoutes.has(pathname) ? null : (
    <DashboardPage />
  );

  return <DashboardLayout>{content}</DashboardLayout>;
}

export default function MedeskDashboardDemo() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="medesk-theme">
      <DashboardNavigationProvider>
        <DashboardRoute />
      </DashboardNavigationProvider>
    </ThemeProvider>
  );
}
