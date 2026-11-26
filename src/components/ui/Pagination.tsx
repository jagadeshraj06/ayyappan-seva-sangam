"use client";

import { AppLink } from "@/lib/client-nav";

export function Pagination({
  page,
  totalPages,
  total,
  basePath,
  searchParams,
}: {
  page: number;
  totalPages: number;
  total: number;
  basePath: string;
  searchParams?: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) {
    return (
      <p className="text-sm text-muted">
        {total === 0 ? "No records" : `Showing ${total} record${total === 1 ? "" : "s"}`}
      </p>
    );
  }

  const makeHref = (p: number) => {
    const params = new URLSearchParams();
    Object.entries(searchParams ?? {}).forEach(([k, v]) => {
      if (v && k !== "page") params.set(k, v);
    });
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted">
        Page {page} of {totalPages} · {total} records
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <AppLink
            href={makeHref(page - 1)}
            className="cursor-pointer rounded-md border border-border-strong px-3 py-1.5 text-sm hover:bg-surface"
          >
            Previous
          </AppLink>
        ) : (
          <span className="rounded-md border border-border px-3 py-1.5 text-sm text-muted opacity-50">
            Previous
          </span>
        )}
        {page < totalPages ? (
          <AppLink
            href={makeHref(page + 1)}
            className="cursor-pointer rounded-md border border-border-strong px-3 py-1.5 text-sm hover:bg-surface"
          >
            Next
          </AppLink>
        ) : (
          <span className="rounded-md border border-border px-3 py-1.5 text-sm text-muted opacity-50">
            Next
          </span>
        )}
      </div>
    </div>
  );
}
