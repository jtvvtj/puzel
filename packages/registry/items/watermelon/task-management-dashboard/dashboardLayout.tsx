import { AppSidebar } from "./task-management-dashboard"
import {
  SidebarInset,
  SidebarProvider,
} from "@reg/watermelon/agndex-dashboard/sidebar"

export const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SidebarProvider className="h-svh overflow-hidden">
      <AppSidebar />
      <SidebarInset className="border overflow-hidden min-h-0 rounded-md!">
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}