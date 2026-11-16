import { SidebarProvider } from '@reg/shadcn/sidebar/sidebar';
import { AppSidebar } from '@reg/blocks-so/sidebar-05/app-sidebar';

export default function Demo() {
  return (
    <SidebarProvider>
      <div className="flex h-dvh w-full">
        <AppSidebar />
      </div>
    </SidebarProvider>
  );
}
