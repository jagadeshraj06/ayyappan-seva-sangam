import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { Alert } from "@/components/ui/Alert";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { getContributors } from "@/lib/queries";
import { formatCurrency, formatDate, formatPhone } from "@/lib/format";


type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

export default async function ContributorsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const search = first(sp.q) ?? "";
  const page = Number(first(sp.page) || "1");

  let result;
  let error: string | null = null;

  try {
    result = await getContributors(search, page, 20);
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load contributors";
    result = { data: [], total: 0, page: 1, pageSize: 20, totalPages: 0 };
  }

  return (
    <div>
      <PageHeader
        title="Contributors"
        description="People who have contributed money or goods"
      />

      <form method="get" className="mb-4 flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={search}
          placeholder="Search by name or phone"
          className="min-w-[220px] flex-1 rounded-md border border-border-strong px-3 py-2.5 text-sm"
        />
        <button
          type="submit"
          className="rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Search
        </button>
      </form>

      {error && (
        <div className="mb-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      <Card className="overflow-hidden">
        {result.data.length === 0 ? (
          <EmptyState
            title="No contributors yet"
            description="Contributors appear automatically when you add contributions."
            action={
              <Link
                href="/contributions/new"
                className="text-sm font-medium text-accent hover:underline"
              >
                + Add Contribution
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Total money</th>
                  <th className="px-4 py-3 font-medium">Contributions</th>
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
                      <Link
                        href={`/contributors/${c.id}`}
                        className="font-medium text-foreground hover:text-accent hover:underline"
                      >
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {formatPhone(c.phone)}
                    </td>
                    <td className="px-4 py-3">
                      {formatCurrency(c.total_money)}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {c.contribution_count}
                      {c.goods_count > 0 ? ` · ${c.goods_count} goods` : ""}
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
          basePath="/contributors"
          searchParams={{ q: search || undefined }}
        />
      </div>
    </div>
  );
}
