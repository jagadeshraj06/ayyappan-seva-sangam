"use client";

import { AppLink, useSearchParams } from "@/lib/client-nav";
import { useMemo } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import {
  PAGE_SIZE,
  Pagination,
  useSyncedPage,
} from "@/components/ui/Pagination";
import { PurchaseFilters } from "@/components/purchases/PurchaseFilters";
import { PurchasesTable } from "@/components/purchases/PurchasesTable";
import { useDataStore } from "@/lib/data-store";
import { filterPurchases, selectPurchaseStats } from "@/lib/data-selectors";
import { formatCurrency } from "@/lib/format";
import type { PaymentStatus } from "@/lib/types";

export function PurchasesView() {
  const searchParams = useSearchParams();
  const { purchases } = useDataStore();
  const quick = searchParams.get("quick") || undefined;
  const pageSize = PAGE_SIZE.purchases;
  const requestedPage = Number(searchParams.get("page") || "1");

  const filterValues = {
    item: searchParams.get("item") || undefined,
    vendor: searchParams.get("vendor") || undefined,
    status: searchParams.get("status") || undefined,
    fromDate: searchParams.get("fromDate") || undefined,
    toDate: searchParams.get("toDate") || undefined,
    dueFrom: searchParams.get("dueFrom") || undefined,
    dueTo: searchParams.get("dueTo") || undefined,
    quick,
  };

  const stats = useMemo(() => selectPurchaseStats(purchases), [purchases]);

  const result = useMemo(
    () =>
      filterPurchases(purchases, {
        item: filterValues.item,
        vendor: filterValues.vendor,
        status: (filterValues.status as PaymentStatus | undefined) || undefined,
        fromDate: filterValues.fromDate,
        toDate: filterValues.toDate,
        dueFrom: filterValues.dueFrom,
        dueTo: filterValues.dueTo,
        pendingOnly: quick === "pending",
        overdueOnly: quick === "overdue",
        page: requestedPage,
        pageSize,
      }),
    [purchases, searchParams, quick, requestedPage, pageSize]
  );

  useSyncedPage(
    requestedPage,
    result.page,
    result.totalPages,
    "/purchases",
    filterValues
  );

  return (
    <div>
      <PageHeader
        title="Purchases & Payments"
        description="Track Sangam purchases, installments, and pending balances"
        actions={
          <AppLink href="/purchases/new" className="inline-block cursor-pointer">
            <Button>+ Add Purchase</Button>
          </AppLink>
        }
      />

      {(stats.overdueCount > 0 || stats.dueSoonCount > 0) && (
        <div className="mb-6 space-y-2">
          {stats.overdueCount > 0 && (
            <Alert variant="error">
              {stats.overdueCount} overdue purchase
              {stats.overdueCount === 1 ? "" : "s"} need attention.{" "}
              <AppLink href="/purchases?quick=overdue" className="underline">
                View overdue
              </AppLink>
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

      <Card className="mt-4 overflow-hidden">
        <PurchasesTable purchases={result.data} />
      </Card>

      <div className="mt-4">
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          pageSize={pageSize}
          basePath="/purchases"
          searchParams={filterValues}
        />
      </div>
    </div>
  );
}
