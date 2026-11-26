import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { Alert } from "@/components/ui/Alert";
import { Pagination } from "@/components/ui/Pagination";
import { ContributionFilters } from "@/components/contributions/ContributionFilters";
import { ContributionsTable } from "@/components/contributions/ContributionsTable";
import { getContributions } from "@/lib/queries";
import type { ContributionType } from "@/lib/types";


type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

export default async function ContributionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const filters = {
    name: first(sp.name),
    phone: first(sp.phone),
    type: (first(sp.type) as ContributionType | undefined) || undefined,
    month: first(sp.month),
    year: first(sp.year),
    fromDate: first(sp.fromDate),
    toDate: first(sp.toDate),
    page: Number(first(sp.page) || "1"),
    pageSize: 20,
  };

  const filterValues = {
    name: filters.name,
    phone: filters.phone,
    type: filters.type,
    month: filters.month,
    year: filters.year,
    fromDate: filters.fromDate,
    toDate: filters.toDate,
  };

  let result;
  let error: string | null = null;

  try {
    result = await getContributions(filters);
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load contributions";
    result = { data: [], total: 0, page: 1, pageSize: 20, totalPages: 0 };
  }

  const hasFilters = Object.values(filterValues).some(Boolean);

  return (
    <div>
      <PageHeader
        title="Contributions"
        description="Search, filter and export every record"
      />

      <ContributionFilters values={filterValues} showExport />

      <div className="mt-4 text-sm text-muted">
        Showing {result.data.length} of {result.total} records
        {hasFilters ? " · filters work together" : ""}
      </div>

      {error && (
        <div className="mt-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      <Card className="mt-4 overflow-hidden">
        <ContributionsTable contributions={result.data} />
      </Card>

      <div className="mt-4">
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          basePath="/contributions"
          searchParams={filterValues}
        />
      </div>
    </div>
  );
}
