"use client";

import { useMemo } from "react";
import { useSearchParams } from "@/lib/client-nav";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import {
  PAGE_SIZE,
  Pagination,
  useSyncedPage,
} from "@/components/ui/Pagination";
import { ContributionFilters } from "@/components/contributions/ContributionFilters";
import { ContributionsTable } from "@/components/contributions/ContributionsTable";
import { useDataStore } from "@/lib/data-store";
import { filterContributions } from "@/lib/data-selectors";
import type { ContributionStatus, ContributionType } from "@/lib/types";

export function ContributionsView() {
  const searchParams = useSearchParams();
  const { contributions } = useDataStore();
  const pageSize = PAGE_SIZE.contributions;
  const requestedPage = Number(searchParams.get("page") || "1");

  const filterValues = {
    name: searchParams.get("name") || undefined,
    phone: searchParams.get("phone") || undefined,
    type: (searchParams.get("type") as ContributionType | undefined) || undefined,
    status:
      (searchParams.get("status") as ContributionStatus | undefined) ||
      undefined,
    month: searchParams.get("month") || undefined,
    year: searchParams.get("year") || undefined,
    fromDate: searchParams.get("fromDate") || undefined,
    toDate: searchParams.get("toDate") || undefined,
  };

  const result = useMemo(
    () =>
      filterContributions(contributions, {
        ...filterValues,
        page: requestedPage,
        pageSize,
      }),
    [contributions, searchParams, requestedPage, pageSize]
  );

  useSyncedPage(
    requestedPage,
    result.page,
    result.totalPages,
    "/contributions",
    filterValues
  );

  const hasFilters = Object.values(filterValues).some(Boolean);

  return (
    <div>
      <PageHeader
        title="Contributions"
        description="Search, filter and export every record"
      />

      <ContributionFilters values={filterValues} showExport />

      {hasFilters && (
        <div className="mt-4 text-sm text-muted">Filters work together</div>
      )}

      <Card className="mt-4 overflow-hidden">
        <ContributionsTable contributions={result.data} />
      </Card>

      <div className="mt-4">
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          pageSize={pageSize}
          basePath="/contributions"
          searchParams={filterValues}
        />
      </div>
    </div>
  );
}
