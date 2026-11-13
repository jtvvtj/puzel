import { SidebarInset, SidebarProvider } from '@reg/shadcn/sidebar/sidebar';
import { DashboardSidebar } from './app-sidebar';

export default function Sidebar03() {
  return (
    <SidebarProvider>
      <div className="relative flex h-dvh w-full">
        <DashboardSidebar />
        <SidebarInset className="flex flex-col" />
      </div>
    </SidebarProvider>
  );
}

export { Sidebar03 }
