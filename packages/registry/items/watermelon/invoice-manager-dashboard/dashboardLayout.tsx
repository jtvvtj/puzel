import { AppSidebar } from "./invoice-manager-dashboard"
import { SiteHeader } from "./site-header"
import {
    SidebarInset,
    SidebarProvider,
} from "@reg/watermelon/agndex-dashboard/sidebar"

export const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <SiteHeader />
                <main className="flex-1">
                    {children}
                </main>
            </SidebarInset>
        </SidebarProvider>
    )
}