"use client";
import { FailedPayments } from "./failed-payment";
import { DashboardHeader } from "./header";
import { PaymentsSummary } from "./payment-summary";
import { RevenueChart } from "./revenue-charts";
import { TransactionsTable } from "./transaction-table";
import { SidebarTrigger, useSidebar } from "@reg/watermelon/agndex-dashboard/sidebar";

export default function DashboardView() {
  const { isMobile } = useSidebar();

  return (
    <div className="flex flex-col min-h-screen w-full px-4 md:px-12 pt-16 pb-4 2xl:px-40 font-sans  gap-8 overflow-y-scroll overflow-x-hidden">
      {isMobile && <SidebarTrigger className="absolute inset-0" />}
      <DashboardHeader />
      <RevenueChart />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PaymentsSummary />
        <FailedPayments />
      </div>
      <TransactionsTable />
    </div>
  );
}