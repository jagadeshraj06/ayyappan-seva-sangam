import Link from "next/link";
import { connection } from "next/server";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Pagination } from "@/components/ui/Pagination";
import { PurchaseFilters } from "@/components/purchases/PurchaseFilters";
import { PurchasesTable } from "@/components/purchases/PurchasesTable";
import {
  getPurchaseDashboardStats,
  getPurchases,
} from "@/lib/purchases";
import { formatCurrency } from "@/lib/format";
import type { PaymentStatus, PurchaseDashboardStats } from "@/lib/types";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

export default async function PurchasesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const sp = await searchParams;
  const quick = first(sp.quick);

  const filterValues = {
    item: first(sp.item),
    vendor: first(sp.vendor),
    status: first(sp.status),
    fromDate: first(sp.fromDate),
    toDate: first(sp.toDate),
    dueFrom: first(sp.dueFrom),
    dueTo: first(sp.dueTo),
    quick,
  };

  const filters = {
    item: filterValues.item,
    vendor: filterValues.vendor,
    status: (filterValues.status as PaymentStatus | undefined) || undefined,
    fromDate: filterValues.fromDate,
    toDate: filterValues.toDate,
    dueFrom: filterValues.dueFrom,
    dueTo: filterValues.dueTo,
    pendingOnly: quick === "pending",
    overdueOnly: quick === "overdue",
    page: Number(first(sp.page) || "1"),
    pageSize: 20,
  };

  let stats: PurchaseDashboardStats;
  let result;
  let error: string | null = null;

  try {
    [stats, result] = await Promise.all([
      getPurchaseDashboardStats(),
      getPurchases(filters),
    ]);
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load purchases";
    stats = {
      totalPurchases: 0,
      totalPurchaseValue: 0,
      totalAmountPaid: 0,
      totalPendingAmount: 0,
      overdueCount: 0,
      dueSoonCount: 0,
    };
    result = { data: [], total: 0, page: 1, pageSize: 20, totalPages: 0 };
  }

  return (
    <div>
      <PageHeader
        title="Purchases & Payments"
        description="Track Sangam purchases, installments, and pending balances"
        actions={
          <Link href="/purchases/new">
            <Button>+ Add Purchase</Button>
          </Link>
        }
      />

      {error && (
        <div className="mb-6">
          <Alert variant="error">
            Could not load purchases: {error}. If this is the first time, run
            the purchases SQL migration in Supabase.
          </Alert>
        </div>
      )}

      {(stats.overdueCount > 0 || stats.dueSoonCount > 0) && (
        <div className="mb-6 space-y-2">
          {stats.overdueCount > 0 && (
            <Alert variant="error">
              {stats.overdueCount} overdue purchase
              {stats.overdueCount === 1 ? "" : "s"} need attention.{" "}
              <Link href="/purchases?quick=overdue" className="underline">
                View overdue
              </Link>
            </Alert>
          )}
          {stats.dueSoonCount > 0 && (
            <Alert variant="info">
              {stats.dueSoonCount} payment
              {stats.dueSoonCount === 1 ? "" : "s"} due within 7 days.
            </Alert>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total Purchases" value={String(stats.totalPurchases)} />
        <StatCard
          label="Total Purchase Value"
          value={formatCurrency(stats.totalPurchaseValue)}
        />
        <StatCard
          label="Total Amount Paid"
          value={formatCurrency(stats.totalAmountPaid)}
        />
        <StatCard
          label="Total Pending"
          value={formatCurrency(stats.totalPendingAmount)}
        />
        <StatCard
          label="Overdue Payments"
          value={String(stats.overdueCount)}
          hint={
            stats.overdueCount > 0 ? "Past due date with balance left" : undefined
          }
        />
      </div>

      <div className="mt-6">
        <PurchaseFilters values={filterValues} />
      </div>

      <div className="mt-4 text-sm text-muted">
        Showing {result.data.length} of {result.total} purchases
      </div>

      <Card className="mt-4 overflow-hidden">
        <PurchasesTable purchases={result.data} />
      </Card>

      <div className="mt-4">
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          basePath="/purchases"
          searchParams={filterValues}
        />
      </div>
    </div>
  );
}
