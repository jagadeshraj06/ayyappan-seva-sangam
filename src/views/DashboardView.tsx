"use client";

import { useMemo } from "react";
import { AppLink, useSearchParams } from "@/lib/client-nav";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  PAGE_SIZE,
  Pagination,
  useSyncedPage,
} from "@/components/ui/Pagination";
import { ContributionsTable } from "@/components/contributions/ContributionsTable";
import { useDataStore } from "@/lib/data-store";
import {
  filterContributions,
  selectDashboardStats,
} from "@/lib/data-selectors";
import { formatCurrency } from "@/lib/format";

export function DashboardView() {
  const searchParams = useSearchParams();
  const { contributions, contributors } = useDataStore();
  const stats = selectDashboardStats(contributions, contributors);
  const pageSize = PAGE_SIZE.dashboard;
  const requestedPage = Number(searchParams.get("page") || "1");

  const result = useMemo(() => {
    const newestFirst = [...contributions].sort((a, b) =>
      b.contribution_date.localeCompare(a.contribution_date)
    );
    return filterContributions(newestFirst, {
      page: requestedPage,
      pageSize,
    });
  }, [contributions, requestedPage, pageSize]);

  useSyncedPage(requestedPage, result.page, result.totalPages, "/", undefined);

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

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Pending Amount"
          value={formatCurrency(stats.pendingMoneyAmount)}
          hint={
            stats.pendingMoneyCount === 0
              ? "No money pending"
              : `${stats.pendingMoneyCount} money contribution${
                  stats.pendingMoneyCount === 1 ? "" : "s"
                } unpaid`
          }
        />
        <StatCard
          label="Pending Contributions"
          value={String(stats.pendingCount)}
          hint={
            stats.pendingCount === 0
              ? "All clear"
              : [
                  stats.pendingMoneyCount
                    ? `${stats.pendingMoneyCount} money`
                    : null,
                  stats.pendingGoodsCount
                    ? `${stats.pendingGoodsCount} goods`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")
          }
        />
        <Card className="flex flex-col justify-between p-5">
          <div>
            <p className="text-sm text-muted">Pending follow-up</p>
            <p className="mt-2 text-sm text-foreground">
              {stats.pendingCount === 0
                ? "No pending contributions right now."
                : "Review unpaid / incomplete contributions and mark them paid when received."}
            </p>
          </div>
          <AppLink
            href="/contributions?status=pending"
            className="mt-4 text-sm font-medium text-accent hover:underline"
          >
            {stats.pendingCount === 0
              ? "Open contributions"
              : "View pending list →"}
          </AppLink>
        </Card>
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
        <ContributionsTable contributions={result.data} showActions={false} />
      </Card>

      <div className="mt-4">
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          pageSize={pageSize}
          basePath="/"
        />
      </div>
    </div>
  );
}
