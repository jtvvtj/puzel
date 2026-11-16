import { useState } from 'react'
import { DashboardLayout } from '@reg/watermelon/incident-management/dashboardLayout'
import { ActiveStreamViews } from '@reg/watermelon/incident-management/incident-management'

export default function IncidentManagementDashboardDemo() {
    const [currentView, setCurrentView] = useState("Activity Stream");

    const renderContent = () => {
        switch (currentView) {
            case "Activity Stream":
                return <ActiveStreamViews />;
            default:
                return <ActiveStreamViews />;
        }
    };

    return (
        <DashboardLayout onNavigate={setCurrentView} currentView={currentView}>
            {renderContent()}
        </DashboardLayout>
    )
}
