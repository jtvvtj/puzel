import { CustomersContent } from "./customers-content";
import { JobDetailsContent } from "./job-details-content";
import { JobsContent } from "./jobs-content";
import { DashboardShell } from "./dashboard-shell";
import {
  DashboardNavigationProvider,
  useDashboardNavigation,
} from "./navigation";

function DashboardRoute() {
  const { pathname } = useDashboardNavigation();

  let content = <CustomersContent />;

  if (pathname.startsWith("/jobs/")) {
    content = <JobDetailsContent />;
  } else if (pathname === "/jobs") {
    content = <JobsContent />;
  }

  return <DashboardShell>{content}</DashboardShell>;
}

export default function DashboardView() {
  return (
    <DashboardNavigationProvider>
      <DashboardRoute />
    </DashboardNavigationProvider>
  );
}
