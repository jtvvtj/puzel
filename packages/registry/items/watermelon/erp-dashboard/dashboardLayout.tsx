import { AppSidebar } from "./app-sidebar"
import {
    SidebarInset,
    SidebarProvider,
} from "@reg/watermelon/agndex-dashboard/sidebar"
import SiteHeader from "./site-header"


export const DashboardLayout = ({ children, onNavigate, currentView }: { children: React.ReactNode; onNavigate?: (view: string) => void; currentView?: string }) => {
    return (
        <SidebarProvider>
            <AppSidebar onNavigate={onNavigate} currentView={currentView} />
            <SidebarInset>
                <SiteHeader />
                <main className="flex-1">
                    {children}
                </main>
            </SidebarInset>
        </SidebarProvider>
    )
}