"use client";

import { useState } from "react";
import { DashboardLayout } from "@reg/watermelon/hrm/dashboardLayout";
import { DashboardView } from "@reg/watermelon/hrm/dashboardView";

export default function HrmDashboardDemo() {
    const [currentView, setCurrentView] = useState("Dashboard");

    const renderContent = () => {
        switch (currentView) {
            case "Dashboard":
                return <DashboardView />;
            default:
                return <DashboardView />;
        }
    };

    return (
        <DashboardLayout onNavigate={setCurrentView} currentView={currentView}>
            {renderContent()}
        </DashboardLayout>
    );
}
