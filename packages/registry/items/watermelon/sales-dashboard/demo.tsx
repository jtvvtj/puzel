import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import DashboardLayout from '@reg/watermelon/sales-dashboard/dashboardLayout'
import { DealsBoardView } from '@reg/watermelon/sales-dashboard/dealsboardView'
import { CompanyView } from '@reg/watermelon/sales-dashboard/sales-dashboard'

export default function SalesDashboardDemo() {
    const [currentView, setCurrentView] = useState("Companies");

    const renderContent = () => {
        switch (currentView) {
            case "Companies":
                return <CompanyView />;
            case "Deals Board":
                return <DealsBoardView />;
            default:
                return <CompanyView />;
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
