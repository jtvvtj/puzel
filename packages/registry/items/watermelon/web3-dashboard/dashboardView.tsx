
import { AssetTableCard } from './asset-table-card';
import { borrowedAssets, netWorthAssets } from './data';
import { DashboardTopbar } from './topbar';
import { MarketsPanel } from './markets-panel';
import { PortfolioPanel } from './portfolio-panel';
import { StatGrid } from './stat-card';
export default function DashboardView() {
  return (
    <main className="flex-1 px-4 pb-7 lg:px-8">
      <DashboardTopbar />
      <div className="mx-auto grid gap-4">
        <StatGrid />
        <section className="grid gap-3 xl:grid-cols-4">
          <PortfolioPanel />
          <MarketsPanel />
        </section>
        <section className="grid gap-3 xl:grid-cols-2">
          <AssetTableCard
            title="Net Worth"
            assets={netWorthAssets}
            action="Deposit"
            valueLabel="Value"
          />
          <AssetTableCard
            title="Borrowed Assets"
            assets={borrowedAssets}
            action="Borrow More"
            valueLabel="APY"
            external
          />
        </section>
      </div>
    </main>
  );
}