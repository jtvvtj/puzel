import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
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

    // el dashboard usa useLocation (react-router): fuera de una app necesita un router en memoria
    return (
        <MemoryRouter>
            <DashboardLayout onNavigate={setCurrentView} currentView={currentView}>
                {renderContent()}
            </DashboardLayout>
        </MemoryRouter>
    )
}
