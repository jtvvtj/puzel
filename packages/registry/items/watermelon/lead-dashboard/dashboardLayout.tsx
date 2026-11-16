"use client"

import { AppSidebar } from "./lead-dashboard"
import {
    SidebarInset,
    SidebarProvider,
} from "@reg/watermelon/agndex-dashboard/sidebar"
import { SiteHeader } from "./site-header"

export const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset className="h-svh overflow-hidden">
                <SiteHeader />
                <main className="flex-1 overflow-hidden h-full">
                    {children}
                </main>
            </SidebarInset>
        </SidebarProvider>
    )
}
