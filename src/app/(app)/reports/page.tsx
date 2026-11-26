import { PageHeader } from "@/components/layout/PageHeader";
import { Card, StatCard } from "@/components/ui/Card";
import { Alert } from "@/components/ui/Alert";
import { getReportData } from "@/lib/queries";
import { formatCurrency, formatDate, formatPhone } from "@/lib/format";


type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

const currentYear = new Date().getFullYear();

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const filters = {
    fromDate: first(sp.fromDate),
    toDate: first(sp.toDate),
    year: first(sp.year),
    month: first(sp.month),
  };

  let report;
  let error: string | null = null;

  try {
    report = await getReportData(filters);
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load reports";
    report = {
      contributions: [],
      totalMoney: 0,
      contributorWise: [],
      dateWise: [],
      goodsItems: [],
      monthly: [],
    };
  }

  const qs = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v) qs.set(k, v);
  });
  const filterQuery = qs.toString();

  return (
    <div>
      <PageHeader
        title="Reports / Export"
        description="Summaries for a selected period — filter and download"
      />

      <Card className="mb-6 p-4 sm:p-5">
        <form
          method="get"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
        >
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Year</span>
            <select
              name="year"
              defaultValue={filters.year ?? ""}
              className="rounded-md border border-border-strong px-3 py-2.5"
            >
              <option value="">All years</option>
              {Array.from({ length: 8 }, (_, i) => String(currentYear - i)).map(
                (y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                )
              )}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Month</span>
            <select
              name="month"
              defaultValue={filters.month ?? ""}
              className="rounded-md border border-border-strong px-3 py-2.5"
            >
              <option value="">All months</option>
              {[
                "January",
                "February",
                "March",
                "April",
                "May",
                "June",
                "July",
                "August",
                "September",
                "October",
                "November",
                "December",
              ].map((label, i) => (
                <option key={label} value={String(i + 1)}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">From</span>
            <input
              type="date"
              name="fromDate"
              defaultValue={filters.fromDate ?? ""}
              className="rounded-md border border-border-strong px-3 py-2.5"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">To</span>
            <input
              type="date"
              name="toDate"
              defaultValue={filters.toDate ?? ""}
              className="rounded-md border border-border-strong px-3 py-2.5"
            />
          </label>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
            >
              Apply
            </button>
            <a
              href="/reports"
              className="rounded-md border border-border-strong px-4 py-2.5 text-sm hover:bg-surface"
            >
              Clear
            </a>
          </div>
        </form>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
          <span className="w-full text-xs font-medium uppercase tracking-wide text-muted sm:mr-2 sm:w-auto sm:self-center">
            Download
          </span>
          {[
            ["all", "All records"],
            ["filtered", "Filtered"],
            ["date", "Date-wise"],
            ["name", "Name-wise"],
            ["money", "Money only"],
            ["goods", "Goods only"],
          ].map(([scope, label]) => (
            <div key={scope} className="flex items-center gap-1">
              <span className="text-xs text-muted">{label}:</span>
              <a
                href={`/api/export?format=xlsx&scope=${scope}&${filterQuery}`}
                className="rounded border border-border px-2 py-1 text-xs hover:bg-surface"
              >
                xlsx
              </a>
              <a
                href={`/api/export?format=csv&scope=${scope}&${filterQuery}`}
                className="rounded border border-border px-2 py-1 text-xs hover:bg-surface"
              >
                csv
              </a>
            </div>
          ))}
        </div>
      </Card>

      {error && (
        <div className="mb-6">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Total money received (period)"
          value={formatCurrency(report.totalMoney)}
          hint={`${report.contributions.filter((c) => c.contribution_type === "money").length} money contributions`}
        />
        <StatCard
          label="Goods / items received"
          value={String(report.goodsItems.length)}
          hint={`${report.contributions.filter((c) => c.contribution_type === "goods").length} goods contributions`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <h2 className="font-semibold">Contributor-wise money</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th className="px-4 py-2 font-medium">Name</th>
                  <th className="px-4 py-2 font-medium">Phone</th>
                  <th className="px-4 py-2 font-medium">Total</th>
                  <th className="px-4 py-2 font-medium">#</th>
                </tr>
              </thead>
              <tbody>
                {report.contributorWise.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-muted">
                      No money contributions in this period
                    </td>
                  </tr>
                ) : (
                  report.contributorWise.map((row) => (
                    <tr key={row.id} className="border-b border-border">
                      <td className="px-4 py-2">{row.name}</td>
                      <td className="px-4 py-2 text-muted">
                        {formatPhone(row.phone)}
                      </td>
                      <td className="px-4 py-2">{formatCurrency(row.total)}</td>
                      <td className="px-4 py-2 text-muted">{row.count}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <h2 className="font-semibold">Date-wise summary</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th className="px-4 py-2 font-medium">Date</th>
                  <th className="px-4 py-2 font-medium">Money</th>
                  <th className="px-4 py-2 font-medium">Goods items</th>
                  <th className="px-4 py-2 font-medium">#</th>
                </tr>
              </thead>
              <tbody>
                {report.dateWise.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-muted">
                      No records in this period
                    </td>
                  </tr>
                ) : (
                  report.dateWise.map((row) => (
                    <tr key={row.date} className="border-b border-border">
                      <td className="px-4 py-2">{formatDate(row.date)}</td>
                      <td className="px-4 py-2">{formatCurrency(row.money)}</td>
                      <td className="px-4 py-2">{row.goodsCount}</td>
                      <td className="px-4 py-2 text-muted">{row.count}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <h2 className="font-semibold">Goods / items received</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th className="px-4 py-2 font-medium">Date</th>
                  <th className="px-4 py-2 font-medium">Contributor</th>
                  <th className="px-4 py-2 font-medium">Item</th>
                  <th className="px-4 py-2 font-medium">Qty</th>
                </tr>
              </thead>
              <tbody>
                {report.goodsItems.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-muted">
                      No goods in this period
                    </td>
                  </tr>
                ) : (
                  report.goodsItems.map((row, i) => (
                    <tr key={`${row.date}-${row.item_name}-${i}`} className="border-b border-border">
                      <td className="px-4 py-2">{formatDate(row.date)}</td>
                      <td className="px-4 py-2">{row.contributor}</td>
                      <td className="px-4 py-2">{row.item_name}</td>
                      <td className="px-4 py-2 text-muted">
                        {row.quantity ?? "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <h2 className="font-semibold">Monthly contribution summary</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th className="px-4 py-2 font-medium">Month</th>
                  <th className="px-4 py-2 font-medium">Money</th>
                  <th className="px-4 py-2 font-medium">Goods items</th>
                  <th className="px-4 py-2 font-medium">#</th>
                </tr>
              </thead>
              <tbody>
                {report.monthly.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-muted">
                      No records
                    </td>
                  </tr>
                ) : (
                  report.monthly.map((row) => (
                    <tr key={row.month} className="border-b border-border">
                      <td className="px-4 py-2">{row.month}</td>
                      <td className="px-4 py-2">{formatCurrency(row.money)}</td>
                      <td className="px-4 py-2">{row.goodsCount}</td>
                      <td className="px-4 py-2 text-muted">{row.count}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
