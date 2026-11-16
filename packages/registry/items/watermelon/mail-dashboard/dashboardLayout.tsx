"use client"

import { AppSidebar } from "./mail-dashboard"
import {
    SidebarInset,
    SidebarProvider,
} from "@reg/shadcn/sidebar/sidebar"

export function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <SidebarProvider className="bg-background"
            defaultOpen={false}
            style={{
                "--sidebar-width-icon": "4rem",
            } as React.CSSProperties}
        >
            <AppSidebar />
            <SidebarInset>
                {children}
            </SidebarInset>
        </SidebarProvider>
    )
}