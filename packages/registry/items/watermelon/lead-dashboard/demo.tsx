"use client";

import { DashboardLayout } from "@reg/watermelon/lead-dashboard/dashboardLayout";
import { KanbanBoardView } from "@reg/watermelon/lead-dashboard/kanbanBoardView";

export default function LeadDashboardDemo() {
    return (
        <DashboardLayout>
            <KanbanBoardView />
        </DashboardLayout>
    );
}
