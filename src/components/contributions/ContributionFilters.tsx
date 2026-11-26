"use client";

import { Button } from "@/components/ui/Button";
import { AppLink, useClientNav } from "@/lib/client-nav";

const months = [
  { value: "", label: "All months" },
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

const currentYear = new Date().getFullYear();
const years = [
  { value: "", label: "All years" },
  ...Array.from({ length: 8 }, (_, i) => {
    const y = String(currentYear - i);
    return { value: y, label: y };
  }),
];

export function ContributionFilters({
  values,
  action = "/contributions",
  showExport = false,
}: {
  values: Record<string, string | undefined>;
  action?: string;
  showExport?: boolean;
}) {
  const { navigate } = useClientNav();
  const qs = new URLSearchParams();
  Object.entries(values).forEach(([k, v]) => {
    if (v && k !== "page") qs.set(k, v);
  });
  const filterQuery = qs.toString();

  return (
    <div className="space-y-4 rounded-lg border border-border bg-white p-4 sm:p-5">
      <form
        key={filterQuery}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const params = new URLSearchParams();
          fd.forEach((value, key) => {
            const v = String(value).trim();
            if (v) params.set(key, v);
          });
          const next = params.toString();
          navigate(next ? `${action}?${next}` : action);
        }}
      >
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Search name</span>
          <input
            name="name"
            defaultValue={values.name ?? ""}
            placeholder="Contributor name"
            className="rounded-md border border-border-strong px-3 py-2.5"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Phone</span>
          <input
            name="phone"
            defaultValue={values.phone ?? ""}
            placeholder="Phone number"
            className="rounded-md border border-border-strong px-3 py-2.5"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Type</span>
          <select
            name="type"
            defaultValue={values.type ?? ""}
            className="rounded-md border border-border-strong px-3 py-2.5"
          >
            <option value="">All types</option>
            <option value="money">Money</option>
            <option value="goods">Goods</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Status</span>
          <select
            name="status"
            defaultValue={values.status ?? ""}
            className="rounded-md border border-border-strong px-3 py-2.5"
          >
            <option value="">All statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Month</span>
          <select
            name="month"
            defaultValue={values.month ?? ""}
            className="rounded-md border border-border-strong px-3 py-2.5"
          >
            {months.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Year</span>
          <select
            name="year"
            defaultValue={values.year ?? ""}
            className="rounded-md border border-border-strong px-3 py-2.5"
          >
            {years.map((y) => (
              <option key={y.value} value={y.value}>
                {y.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">From date</span>
          <input
            type="date"
            name="fromDate"
            defaultValue={values.fromDate ?? ""}
            className="rounded-md border border-border-strong px-3 py-2.5"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">To date</span>
          <input
            type="date"
            name="toDate"
            defaultValue={values.toDate ?? ""}
            className="rounded-md border border-border-strong px-3 py-2.5"
          />
        </label>
        <div className="flex items-end gap-2">
          <Button type="submit" className="w-full sm:w-auto">
            Apply filters
          </Button>
          <AppLink
            href={action}
            className="inline-flex cursor-pointer items-center justify-center rounded-md border border-border-strong px-4 py-2.5 text-sm font-medium hover:bg-surface"
          >
            Clear
          </AppLink>
        </div>
      </form>

      {showExport && (
        <div className="mt-4 space-y-3 border-t border-border pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-full text-xs font-medium uppercase tracking-wide text-muted sm:w-auto sm:self-center">
              Download pending list
            </span>
            <a
              href="/api/export?format=xlsx&scope=pending"
              className="cursor-pointer rounded-md border border-border-strong px-3 py-1.5 text-sm hover:bg-surface"
            >
              .xlsx
            </a>
            <a
              href="/api/export?format=csv&scope=pending"
              className="cursor-pointer rounded-md border border-border-strong px-3 py-1.5 text-sm hover:bg-surface"
            >
              .csv
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-full text-xs font-medium uppercase tracking-wide text-muted sm:w-auto sm:self-center">
              Export filtered
            </span>
            <a
              href={`/api/export?format=xlsx&scope=filtered&${filterQuery}`}
              className="cursor-pointer rounded-md border border-border-strong px-3 py-1.5 text-sm hover:bg-surface"
            >
              .xlsx
            </a>
            <a
              href={`/api/export?format=csv&scope=filtered&${filterQuery}`}
              className="cursor-pointer rounded-md border border-border-strong px-3 py-1.5 text-sm hover:bg-surface"
            >
              .csv
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
