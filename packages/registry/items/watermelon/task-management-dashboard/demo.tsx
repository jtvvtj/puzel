"use client";

import { DashboardLayout } from "@reg/watermelon/task-management-dashboard/dashboardLayout";
import TasksPageView from "@reg/watermelon/task-management-dashboard/tasksPageView";

export default function TaskManagementDashboardDemo() {
    return (
        <DashboardLayout>
            <TasksPageView />
        </DashboardLayout>
    );
}
