"use client";

import { useEffect } from "react";
import { AppLink, useClientNav } from "@/lib/client-nav";

export const PAGE_SIZE = {
  dashboard: 10,
  contributors: 15,
  contributions: 5,
  purchases: 5,
} as const;

function buildPageHref(
  basePath: string,
  searchParams: Record<string, string | undefined> | undefined,
  page: number
) {
  const params = new URLSearchParams();
  Object.entries(searchParams ?? {}).forEach(([k, v]) => {
    if (v && k !== "page") params.set(k, v);
  });
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/** Keep ?page= in sync when filters shrink the result set. */
export function useSyncedPage(
  requestedPage: number,
  clampedPage: number,
  totalPages: number,
  basePath: string,
  searchParams?: Record<string, string | undefined>
) {
  const { navigate } = useClientNav();
  const paramsKey = JSON.stringify(searchParams ?? {});

  useEffect(() => {
    const params = JSON.parse(paramsKey) as Record<
      string,
      string | undefined
    >;
    const safeRequested =
      Number.isFinite(requestedPage) && requestedPage >= 1
        ? Math.floor(requestedPage)
        : 1;

    if (!Number.isFinite(requestedPage) || requestedPage < 1) {
      navigate(buildPageHref(basePath, params, 1));
      return;
    }

    if (totalPages === 0) {
      if (safeRequested > 1) {
        navigate(buildPageHref(basePath, params, 1));
      }
      return;
    }

    if (safeRequested !== clampedPage) {
      navigate(buildPageHref(basePath, params, clampedPage));
    }
  }, [requestedPage, clampedPage, totalPages, basePath, paramsKey, navigate]);
}

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  basePath,
  searchParams,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  basePath: string;
  searchParams?: Record<string, string | undefined>;
}) {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const rangeLabel =
    total === 0
      ? "No records"
      : totalPages <= 1
        ? `Showing ${total} record${total === 1 ? "" : "s"}`
        : `Showing ${from}–${to} of ${total}`;

  if (totalPages <= 1) {
    return <p className="text-sm text-muted">{rangeLabel}</p>;
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted">
        {rangeLabel}
        <span className="text-muted/80"> · Page {page} of {totalPages}</span>
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <AppLink
            href={buildPageHref(basePath, searchParams, page - 1)}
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
            href={buildPageHref(basePath, searchParams, page + 1)}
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
