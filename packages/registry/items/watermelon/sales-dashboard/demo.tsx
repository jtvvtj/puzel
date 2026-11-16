import { useState } from 'react'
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

    return (
        <DashboardLayout onNavigate={setCurrentView} currentView={currentView}>
            {renderContent()}
        </DashboardLayout>
    )
}
