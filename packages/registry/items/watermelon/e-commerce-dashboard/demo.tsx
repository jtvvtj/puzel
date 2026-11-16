"use client";

import { useState } from "react";
import { DashboardLayout } from "@reg/watermelon/e-commerce-dashboard/dashboardLayout";
import { DashboardView } from "@reg/watermelon/e-commerce-dashboard/dashboardView";

export default function EcommerceDashboardDemo() {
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
