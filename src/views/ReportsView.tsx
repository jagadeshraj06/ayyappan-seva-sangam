"use client";

import { useMemo, useState } from "react";
import { AppLink, useClientNav, useSearchParams } from "@/lib/client-nav";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, StatCard } from "@/components/ui/Card";
import { useDataStore } from "@/lib/data-store";
import { selectReportData } from "@/lib/data-selectors";
import { formatCurrency, formatDate, formatPhone } from "@/lib/format";

const currentYear = new Date().getFullYear();

const EXPORT_SCOPES = [
  { value: "filtered", label: "Current filters" },
  { value: "all", label: "All records" },
  { value: "pending", label: "Pending list" },
  { value: "paid", label: "Paid list" },
  { value: "date", label: "Date-wise" },
  { value: "name", label: "Name-wise" },
  { value: "money", label: "Money only" },
  { value: "goods", label: "Goods only" },
] as const;

type ExportScope = (typeof EXPORT_SCOPES)[number]["value"];
type ExportFormat = "xlsx" | "csv";

export function ReportsView() {
  const searchParams = useSearchParams();
  const { navigate } = useClientNav();
  const { contributions } = useDataStore();
  const [exportScope, setExportScope] = useState<ExportScope>("filtered");
  const [exportFormat, setExportFormat] = useState<ExportFormat>("xlsx");

  const filters = {
    fromDate: searchParams.get("fromDate") || undefined,
    toDate: searchParams.get("toDate") || undefined,
    year: searchParams.get("year") || undefined,
    month: searchParams.get("month") || undefined,
    status: searchParams.get("status") || undefined,
  };

  const report = useMemo(
    () =>
      selectReportData(contributions, {
        ...filters,
        status: (filters.status as "pending" | "paid" | "" | undefined) || undefined,
      }),
    [contributions, searchParams]
  );

  const qs = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v) qs.set(k, v);
  });
  const filterQuery = qs.toString();

  const exportHref = `/api/export?format=${exportFormat}&scope=${exportScope}${
    filterQuery ? `&${filterQuery}` : ""
  }`;

  return (
    <div>
      <PageHeader
        title="Reports / Export"
        description="Summaries for a selected period — filter and download"
      />

      <Card className="mb-6 p-4 sm:p-5">
        <form
          key={filterQuery}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const params = new URLSearchParams();
            fd.forEach((value, key) => {
              const v = String(value).trim();
              if (v) params.set(key, v);
            });
            const next = params.toString();
            navigate(next ? `/reports?${next}` : "/reports");
          }}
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
            <span className="font-medium">Status</span>
            <select
              name="status"
              defaultValue={filters.status ?? ""}
              className="rounded-md border border-border-strong px-3 py-2.5"
            >
              <option value="">All</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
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
              className="cursor-pointer rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white transition-[colors,transform,box-shadow] duration-200 ease-out hover:scale-[1.04] hover:bg-accent-hover hover:shadow-md active:scale-[0.98]"
            >
              Apply
            </button>
            <AppLink
              href="/reports"
              className="cursor-pointer rounded-md border border-border-strong px-4 py-2.5 text-sm hover:bg-surface"
            >
              Clear
            </AppLink>
          </div>
        </form>

        <div className="mt-4 border-t border-border pt-4">
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">
            Download
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <label className="flex min-w-[200px] flex-1 flex-col gap-1.5 text-sm sm:max-w-xs">
              <span className="font-medium">What to export</span>
              <select
                value={exportScope}
                onChange={(e) => setExportScope(e.target.value as ExportScope)}
                className="rounded-md border border-border-strong px-3 py-2.5"
              >
                {EXPORT_SCOPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">Format</span>
              <div
                className="inline-flex rounded-md border border-border-strong p-0.5"
                role="group"
                aria-label="Export format"
              >
                {(
                  [
                    { value: "xlsx", label: "Excel" },
                    { value: "csv", label: "CSV" },
                  ] as const
                ).map((opt) => {
                  const active = exportFormat === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setExportFormat(opt.value)}
                      className={`cursor-pointer rounded px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                        active
                          ? "bg-accent text-white"
                          : "text-muted hover:bg-surface hover:text-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <a
              href={exportHref}
              className="inline-flex cursor-pointer items-center justify-center rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white transition-[colors,transform,box-shadow] duration-200 ease-out hover:scale-[1.04] hover:bg-accent-hover hover:shadow-md active:scale-[0.98] sm:ml-auto"
            >
              Download
            </a>
          </div>
        </div>
      </Card>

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
