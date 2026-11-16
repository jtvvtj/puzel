import { MemoryRouter } from "react-router-dom"
import DashboardView from "@reg/watermelon/portfolio-dashboard/dashboardView"
import DashboardLayout from "@reg/watermelon/portfolio-dashboard/dashboard-layout"

// el dashboard usa react-router (Link/useLocation): fuera de una app necesita un router en memoria
export default function PortfolioDashboardDemo() {
    return (
        <MemoryRouter>
            <DashboardLayout>
                <DashboardView />
            </DashboardLayout>
        </MemoryRouter>
    )
}
