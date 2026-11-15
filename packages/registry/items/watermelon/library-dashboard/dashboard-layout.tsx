import type { CSSProperties, ReactNode } from 'react';
import { DashboardSidebar } from './sidebar';
import { DashboardTopbar } from './topbar';
import { SidebarProvider } from '@reg/shadcn/sidebar/sidebar';
import { TooltipProvider } from '@reg/watermelon/tooltip/tooltip';
import './dashboard.css';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <SidebarProvider
        defaultOpen={true}
        className="library-dashboard h-svh overflow-hidden"
        style={
          {
            '--sidebar-width': '18.125rem',
            '--sidebar-width-icon': '5rem',
          } as CSSProperties
        }
      >
        <DashboardSidebar />
        <main className="flex-1 overflow-y-auto">
          <DashboardTopbar />
          <div className="px-5 md:px-6 py-6 md:py-8 max-md:mb-16">
            {children}
          </div>
        </main>
      </SidebarProvider>
    </TooltipProvider>
  );
}
