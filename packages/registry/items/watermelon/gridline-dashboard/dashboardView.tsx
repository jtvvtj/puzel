import { DashboardContent } from "./dashboard-content";
import { FlexibilityDashboard } from "./flexibility-dashboard";
import { ModellingDashboard } from "./modelling-dashboard";
import { DashboardShell } from "./dashboard-shell";
import {
  DashboardNavigationProvider,
  useDashboardNavigation,
} from "./navigation";

function DashboardRoute() {
  const { pathname } = useDashboardNavigation();

  return (
    <DashboardShell>
      {pathname === "/modelling" ? (
        <ModellingDashboard />
      ) : pathname === "/flexibility" ? (
        <FlexibilityDashboard />
      ) : (
        <DashboardContent />
      )}
    </DashboardShell>
  );
}

export default function DashboardView() {
  return (
    <DashboardNavigationProvider>
      <DashboardRoute />
    </DashboardNavigationProvider>
  );
}
