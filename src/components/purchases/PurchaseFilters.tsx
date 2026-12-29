"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { AppLink, useClientNav } from "@/lib/client-nav";

const downloadLinkClass =
  "cursor-pointer rounded-md border border-border-strong px-3 py-1.5 text-sm hover:bg-surface";
const purchaseExportPath = "/api/export-purchases";

export function PurchaseFilters({
  values,
}: {
  values: Record<string, string | undefined>;
}) {
  const { navigate } = useClientNav();
  const [scope, setScope] = useState("all");
  const [format, setFormat] = useState("xlsx");
  const exportParams = new URLSearchParams({ scope, format });
  if (scope === "filtered") {
    for (const [key, value] of Object.entries(values)) {
      if (value) exportParams.set(key, value);
    }
  }
  const formKey = Object.entries(values)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${v}`)
    .join("&");

  return (
    <div className="rounded-lg border border-border bg-white p-4 sm:p-5">
      <form
        key={formKey}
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
          navigate(next ? `/purchases?${next}` : "/purchases");
        }}
      >
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Item name</span>
          <input
            name="item"
            defaultValue={values.item ?? ""}
            placeholder="Search item"
            className="rounded-md border border-border-strong px-3 py-2.5"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Vendor</span>
          <input
            name="vendor"
            defaultValue={values.vendor ?? ""}
            placeholder="Search vendor"
            className="rounded-md border border-border-strong px-3 py-2.5"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Payment status</span>
          <select
            name="status"
            defaultValue={values.status ?? ""}
            className="rounded-md border border-border-strong px-3 py-2.5"
          >
            <option value="">All statuses</option>
            <option value="paid">Paid</option>
            <option value="partially_paid">Partially Paid</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Quick filter</span>
          <select
            name="quick"
            defaultValue={values.quick ?? ""}
            className="rounded-md border border-border-strong px-3 py-2.5"
          >
            <option value="">None</option>
            <option value="pending">Pending only</option>
            <option value="overdue">Overdue only</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Purchase from</span>
          <input
            type="date"
            name="fromDate"
            defaultValue={values.fromDate ?? ""}
            className="rounded-md border border-border-strong px-3 py-2.5"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Purchase to</span>
          <input
            type="date"
            name="toDate"
            defaultValue={values.toDate ?? ""}
            className="rounded-md border border-border-strong px-3 py-2.5"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Due from</span>
          <input
            type="date"
            name="dueFrom"
            defaultValue={values.dueFrom ?? ""}
            className="rounded-md border border-border-strong px-3 py-2.5"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Due to</span>
          <input
            type="date"
            name="dueTo"
            defaultValue={values.dueTo ?? ""}
            className="rounded-md border border-border-strong px-3 py-2.5"
          />
        </label>
        <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-4">
          <Button type="submit" className="w-full sm:w-auto">
            Apply filters
          </Button>
          <AppLink
            href="/purchases"
            className="inline-flex cursor-pointer items-center justify-center rounded-md border border-border-strong px-4 py-2.5 text-sm font-medium hover:bg-surface"
          >
            Clear
          </AppLink>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <span className="w-full text-xs font-medium uppercase tracking-wide text-muted sm:w-auto sm:self-center">
          Download
        </span>
        <a
          href={`${purchaseExportPath}?format=xlsx&scope=pending`}
          className={downloadLinkClass}
        >
          Pending list
        </a>
        <select
          aria-label="Purchases to download"
          value={scope}
          onChange={(event) => setScope(event.target.value)}
          className="rounded-md border border-border-strong px-3 py-1.5 text-sm"
        >
          <option value="all">All purchases</option>
          <option value="filtered">Current filters</option>
          <option value="paid">Paid purchases</option>
          <option value="partially_paid">Partially paid purchases</option>
          <option value="pending">Pending balances</option>
          <option value="overdue">Overdue purchases</option>
        </select>
        <select
          aria-label="Download format"
          value={format}
          onChange={(event) => setFormat(event.target.value)}
          className="rounded-md border border-border-strong px-3 py-1.5 text-sm"
        >
          <option value="xlsx">Excel (.xlsx)</option>
          <option value="csv">CSV (.csv)</option>
        </select>
        <a
          href={`${purchaseExportPath}?${exportParams}`}
          className={downloadLinkClass}
        >
          Download file
        </a>
      </div>
    </div>
  );
}
