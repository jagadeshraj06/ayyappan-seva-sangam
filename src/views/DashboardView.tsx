"use client";

import { AppLink } from "@/lib/client-nav";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ContributionsTable } from "@/components/contributions/ContributionsTable";
import { useDataStore } from "@/lib/data-store";
import {
  selectDashboardStats,
  selectRecentContributions,
} from "@/lib/data-selectors";
import { formatCurrency } from "@/lib/format";

export function DashboardView() {
  const { contributions, contributors } = useDataStore();
  const stats = selectDashboardStats(contributions, contributors);
  const recent = selectRecentContributions(contributions, 8);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Overview of all contributions received"
        actions={
          <AppLink href="/contributions/new" className="inline-block cursor-pointer">
            <Button>+ Add Contribution</Button>
          </AppLink>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Amount Received"
          value={formatCurrency(stats.totalAmountReceived)}
          hint="Money contributions only"
        />
        <StatCard
          label="Total Contributors"
          value={String(stats.totalContributors)}
          hint="Unique people"
        />
        <StatCard
          label="Cash Contributions"
          value={formatCurrency(stats.totalCashAmount)}
          hint={`${stats.totalCashCount} contribution${stats.totalCashCount === 1 ? "" : "s"}`}
        />
        <StatCard
          label="Goods / Items"
          value={String(stats.totalGoodsCount)}
          hint="Items received"
        />
      </div>

      <Card className="mt-6 overflow-hidden sm:mt-8">
        <div className="flex items-center justify-between border-b border-border px-4 py-4 sm:px-5">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold">
            Recent Contributions
          </h2>
          <AppLink
            href="/contributions"
            className="text-sm font-medium text-accent hover:underline"
          >
            View all
          </AppLink>
        </div>
        <ContributionsTable contributions={recent} showActions={false} />
      </Card>
    </div>
  );
}
