import Link from "next/link";
import { connection } from "next/server";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ContributionsTable } from "@/components/contributions/ContributionsTable";
import { Alert } from "@/components/ui/Alert";
import { getDashboardStats, getRecentContributions } from "@/lib/queries";
import { formatCurrency } from "@/lib/format";
import type { ContributionWithRelations, DashboardStats } from "@/lib/types";

export default async function DashboardPage() {
  await connection();

  let stats: DashboardStats;
  let recent: ContributionWithRelations[];
  let error: string | null = null;

  try {
    [stats, recent] = await Promise.all([
      getDashboardStats(),
      getRecentContributions(8),
    ]);
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load dashboard";
    stats = {
      totalAmountReceived: 0,
      totalContributors: 0,
      totalCashAmount: 0,
      totalCashCount: 0,
      totalGoodsCount: 0,
    };
    recent = [];
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Overview of all contributions received"
        actions={
          <Link href="/contributions/new">
            <Button>+ Add Contribution</Button>
          </Link>
        }
      />

      {error && (
        <div className="mb-6">
          <Alert variant="error">
            Could not load data from Supabase: {error}. Check your environment
            variables and that the schema migration has been applied.
          </Alert>
        </div>
      )}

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
          <Link
            href="/contributions"
            className="text-sm font-medium text-accent hover:underline"
          >
            View all
          </Link>
        </div>
        <ContributionsTable contributions={recent} showActions={false} />
      </Card>
    </div>
  );
}
