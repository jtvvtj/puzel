
import { DashboardTopbar } from './topbar';
import { DashboardContent } from './portfolio-dashboard';

export default function DashboardView() {
  return (
    <main>
      <DashboardTopbar />
      <DashboardContent />
    </main>
  );
}