"use client";

import { DashboardLayout } from "@reg/watermelon/business-operations-dashboard/dashboardLayout";
import InvoicesPageView from "@reg/watermelon/business-operations-dashboard/invoicesPageView";

export default function BusinessOperationsDashboardDemo() {
    return (
        <DashboardLayout>
            <InvoicesPageView />
        </DashboardLayout>
    );
}
