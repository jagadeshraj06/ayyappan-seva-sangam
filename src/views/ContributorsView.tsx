"use client";

import { AppLink, useClientNav, useSearchParams } from "@/lib/client-nav";
import { useMemo } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import {
  PAGE_SIZE,
  Pagination,
  useSyncedPage,
} from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { useDataStore } from "@/lib/data-store";
import { selectContributorSummaries } from "@/lib/data-selectors";
import { ContributionStatusBadge } from "@/components/ui/Badge";
import { formatCurrency, formatDate } from "@/lib/format";

export function ContributorsView() {
  const searchParams = useSearchParams();
  const { navigate } = useClientNav();
  const { contributors, contributions } = useDataStore();
  const search = searchParams.get("q") ?? "";
  const requestedPage = Number(searchParams.get("page") || "1");
  const pageSize = PAGE_SIZE.contributors;
  const listParams = { q: search || undefined };

  const result = useMemo(
    () =>
      selectContributorSummaries(
        contributors,
        contributions,
        search,
        requestedPage,
        pageSize
      ),
    [contributors, contributions, search, requestedPage, pageSize]
  );

  useSyncedPage(
    requestedPage,
    result.page,
    result.totalPages,
    "/contributors",
    listParams
  );

  return (
    <div>
      <PageHeader
        title="Contributors"
        description="People who have contributed money or goods"
      />

      <form
        className="mb-4 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const q = String(fd.get("q") ?? "").trim();
          navigate(q ? `/contributors?q=${encodeURIComponent(q)}` : "/contributors");
        }}
      >
        <input
          name="q"
          defaultValue={search}
          placeholder="Search by name"
          className="min-w-[220px] flex-1 rounded-md border border-border-strong px-3 py-2.5 text-sm"
        />
        <button
          type="submit"
          className="cursor-pointer rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white transition-[colors,transform,box-shadow] duration-200 ease-out hover:scale-[1.04] hover:bg-accent-hover hover:shadow-md active:scale-[0.98]"
        >
          Search
        </button>
      </form>

      <Card className="overflow-hidden">
        {result.data.length === 0 ? (
          <EmptyState
            title="No contributors yet"
            description="Contributors appear automatically when you add contributions."
            action={
              <AppLink
                href="/contributions/new"
                className="text-sm font-medium text-accent hover:underline"
              >
                + Add Contribution
              </AppLink>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Total money</th>
                  <th className="px-4 py-3 font-medium">Contributions</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Latest</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b border-border last:border-0 hover:bg-surface/60"
                  >
                    <td className="px-4 py-3">
                      <AppLink
                        href={`/contributors/${c.id}`}
                        className="font-medium text-foreground hover:text-accent hover:underline"
                      >
                        {c.name}
                      </AppLink>
                    </td>
                    <td className="px-4 py-3">
                      {formatCurrency(c.total_money)}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {c.contribution_count}
                      {c.goods_count > 0 ? ` · ${c.goods_count} goods` : ""}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <ContributionStatusBadge status={c.status} />
                        {c.pending_count > 0 && c.paid_count > 0 && (
                          <span className="text-xs text-muted">
                            {c.paid_count} paid · {c.pending_count} pending
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {formatDate(c.latest_contribution_date)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="mt-4">
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          pageSize={pageSize}
          basePath="/contributors"
          searchParams={listParams}
        />
      </div>
    </div>
  );
}
