"use client";

import { DashboardLayout } from "@reg/watermelon/invoice-manager-dashboard/dashboardLayout";
import { InvoiceManagerView } from "@reg/watermelon/invoice-manager-dashboard/invoiceManagerView";

export default function InvoiceManagerDashboardDemo() {
    return (
        <DashboardLayout>
            <InvoiceManagerView />
        </DashboardLayout>
    );
}
