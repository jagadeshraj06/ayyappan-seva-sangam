"use client";

import { useState, useTransition } from "react";
import { ChevronDown, Pencil, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { GoodsQuantityProgress } from "@/components/goods/GoodsQuantityProgress";
import { GoodsCatalogForm } from "@/components/goods/GoodsCatalogForm";
import { ContributorQuantityTable } from "@/components/goods/ContributorQuantityTable";
import { formatGoodsQuantity } from "@/lib/goods-tracking";
import type { GoodsTrackingRow } from "@/lib/types";
import { deleteGoodsCatalogItem } from "@/actions/goods-items";
import { useDataStore } from "@/lib/data-store";
import { AppLink } from "@/lib/client-nav";

export function GoodsTrackingCard({ row }: { row: GoodsTrackingRow }) {
  const [listOpen, setListOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const toast = useToast();
  const { refresh } = useDataStore();
  const [pending, startTransition] = useTransition();

  const pct =
    row.targetQuantity > 0
      ? Math.min(100, Math.round((row.totalContributed / row.targetQuantity) * 100))
      : 0;

  const onDelete = () => {
    if (
      !confirm(
        `Delete "${row.goodsItem.name}"? This only works if no contributions are linked.`
      )
    ) {
      return;
    }
    startTransition(async () => {
      const result = await deleteGoodsCatalogItem(row.goodsItem.id);
      if (!result.success) {
        toast.error(result.error ?? "Could not delete");
        return;
      }
      toast.success("Item removed");
      await refresh();
    });
  };

  return (
    <Card className="overflow-hidden shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-surface/30 px-4 py-4 sm:px-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-foreground">
              {row.goodsItem.name}
            </h3>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                pct >= 100
                  ? "bg-success-soft text-success"
                  : "bg-accent-soft text-accent"
              }`}
            >
              {pct}%
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">
            Target {formatGoodsQuantity(row.targetQuantity, row.unit)} ·{" "}
            {row.contributors.length} contributor
            {row.contributors.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <AppLink
            href="/contributions/new"
            className="rounded-md border border-transparent px-2.5 py-1.5 text-xs font-semibold text-accent hover:bg-accent-soft"
          >
            + Contribute
          </AppLink>
          <button
            type="button"
            aria-label="Edit target"
            onClick={() => setEditing((v) => !v)}
            className="rounded-md border border-border p-2 text-muted hover:bg-white"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Delete item"
            disabled={pending}
            onClick={onDelete}
            className="rounded-md border border-border p-2 text-muted hover:bg-white hover:text-danger disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-4 px-4 py-4 sm:px-5">
        <GoodsQuantityProgress
          target={row.targetQuantity}
          contributed={row.totalContributed}
          unit={row.unit}
        />
        <StatsRow row={row} />

        {row.contributors.length > 0 ? (
          <div>
            <button
              type="button"
              onClick={() => setListOpen((v) => !v)}
              className="mb-2 flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm font-medium text-foreground hover:bg-surface"
            >
              <span>View by contributor</span>
              <ChevronDown
                className={`h-4 w-4 text-muted transition-transform ${listOpen ? "rotate-180" : ""}`}
              />
            </button>
            {listOpen && (
              <ContributorQuantityTable
                contributors={row.contributors}
                unit={row.unit}
              />
            )}
          </div>
        ) : (
          <p className="text-sm text-muted">
            No contributions yet.{" "}
            <AppLink href="/contributions/new" className="font-semibold text-accent hover:underline">
              Add contribution
            </AppLink>
          </p>
        )}

        {editing && (
          <EditPanel row={row} onDone={() => setEditing(false)} />
        )}
      </div>
    </Card>
  );
}

function StatsRow({ row }: { row: GoodsTrackingRow }) {
  return (
    <div className="grid gap-2 text-sm sm:grid-cols-3">
      <StatPill label="Contributed" value={formatGoodsQuantity(row.totalContributed, row.unit)} />
      <StatPill label="Remaining" value={formatGoodsQuantity(row.remaining, row.unit)} />
      <StatPill label="People" value={String(row.contributors.length)} />
    </div>
  );
}

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-white px-3 py-2.5 text-center sm:text-left">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
        {label}
      </p>
      <p className="mt-0.5 font-semibold tabular-nums text-foreground">{value}</p>
    </div>
  );
}

function EditPanel({
  row,
  onDone,
}: {
  row: GoodsTrackingRow;
  onDone: () => void;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface/50 p-4">
      <p className="mb-3 text-sm font-medium text-foreground">Edit target</p>
      <GoodsCatalogForm mode="edit" initial={row.goodsItem} onDone={onDone} />
    </div>
  );
}