"use client";

import { DashboardLayout } from "@reg/watermelon/project-management-dashboard/dashboardLayout";
import { SettingsView } from "@reg/watermelon/project-management-dashboard/settingsView";

export default function ProjectManagementDashboardDemo() {
    return (
        <DashboardLayout>
            <SettingsView />
        </DashboardLayout>
    );
}
