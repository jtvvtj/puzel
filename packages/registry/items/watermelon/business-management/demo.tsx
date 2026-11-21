import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { DashboardLayout } from '@reg/watermelon/business-management/dashboardLayout'
import { TimelineView } from '@reg/watermelon/business-management/timelineView'

export default function BusinessManagementDashboardDemo() {
    const [currentView, setCurrentView] = useState("Timeline");

    const renderContent = () => {
        switch (currentView) {
            case "Timeline":
                return <TimelineView />;
            default:
                return <TimelineView />;
        }
    };

    // el sidebar usa useLocation: en el libro se monta dentro de un router en memoria
    return (
        <MemoryRouter>
            <DashboardLayout onNavigate={setCurrentView} currentView={currentView}>
                {renderContent()}
            </DashboardLayout>
        </MemoryRouter>
    )
}
