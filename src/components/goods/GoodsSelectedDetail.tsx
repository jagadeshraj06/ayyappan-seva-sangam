"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Pencil, Target, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { GoodsQuantityProgress } from "@/components/goods/GoodsQuantityProgress";
import { GoodsCatalogForm } from "@/components/goods/GoodsCatalogForm";
import { ContributorQuantityTable } from "@/components/goods/ContributorQuantityTable";
import { GoodsContributionLinesTable } from "@/components/goods/GoodsContributionLinesTable";
import {
  formatGoodsQuantity,
  listGoodsLinesForCatalogItem,
  listGoodsLinesForItemName,
} from "@/lib/goods-tracking";
import type { ContributionWithRelations } from "@/lib/types";
import type { GoodsDiscoveredSummary } from "@/lib/goods-tracking";
import type { GoodsSelection } from "@/lib/goods-selection";
import type { GoodsTrackingRow } from "@/lib/types";
import { deleteGoodsCatalogItem } from "@/actions/goods-items";
import { useDataStore } from "@/lib/data-store";
import { AppLink } from "@/lib/client-nav";

export function GoodsSelectedDetail({
  selection,
  contributions,
}: {
  selection: GoodsSelection;
  contributions: ContributionWithRelations[];
}) {
  if (selection.kind === "catalog") {
    return <CatalogDetail row={selection.row} contributions={contributions} />;
  }
  return <DiscoveredDetail item={selection.item} contributions={contributions} />;
}

function CatalogDetail({
  row,
  contributions,
}: {
  row: GoodsTrackingRow;
  contributions: ContributionWithRelations[];
}) {
  const lines = listGoodsLinesForCatalogItem(row.goodsItem, contributions);
  const [editing, setEditing] = useState(false);
  const editPanelRef = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const { refresh } = useDataStore();
  const [pending, startTransition] = useTransition();

  const pct =
    row.targetQuantity > 0
      ? Math.min(100, Math.round((row.totalContributed / row.targetQuantity) * 100))
      : 0;

  useEffect(() => {
    if (!editing) return;
    editPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [editing]);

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
    <Card className="overflow-hidden shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-surface/30 px-4 py-4 sm:px-5">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-foreground">
            {row.goodsItem.name}
          </h2>
          <p className="mt-1 text-sm text-muted">
            Target {formatGoodsQuantity(row.targetQuantity, row.unit)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
              pct >= 100 ? "bg-success-soft text-success" : "bg-accent-soft text-accent"
            }`}
          >
            {pct}%
          </span>
          <AppLink
            href="/contributions/new"
            className="rounded-md border border-transparent px-2.5 py-1.5 text-xs font-semibold text-accent hover:bg-accent-soft"
          >
            + Contribute
          </AppLink>
          <button
            type="button"
            aria-label={editing ? "Close edit" : "Edit target"}
            aria-pressed={editing}
            onClick={() => setEditing((v) => !v)}
            className={`rounded-md border p-2 transition-colors hover:bg-white ${
              editing
                ? "border-accent bg-accent-soft text-accent"
                : "border-border text-muted"
            }`}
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

      {editing && (
        <div
          ref={editPanelRef}
          className="border-b border-border bg-accent-soft/20 px-4 py-4 sm:px-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-foreground">Edit target</p>
            <button
              type="button"
              className="text-xs font-medium text-muted hover:text-foreground"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
          </div>
          <GoodsCatalogForm
            mode="edit"
            initial={row.goodsItem}
            onDone={() => setEditing(false)}
          />
        </div>
      )}

      <div className="space-y-5 px-4 py-5 sm:px-5">
        <GoodsQuantityProgress
          target={row.targetQuantity}
          contributed={row.totalContributed}
          unit={row.unit}
        />

        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">By contributor (totals)</h3>
          {row.contributors.length > 0 ? (
            <ContributorQuantityTable contributors={row.contributors} unit={row.unit} />
          ) : (
            <p className="text-sm text-muted">
              No contributions yet.{" "}
              <AppLink href="/contributions/new" className="font-semibold text-accent hover:underline">
                Add contribution
              </AppLink>
            </p>
          )}
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">
            All contribution lines ({lines.length})
          </h3>
          <GoodsContributionLinesTable lines={lines} unit={row.unit} />
        </div>
      </div>
    </Card>
  );
}

function DiscoveredDetail({
  item,
  contributions,
}: {
  item: GoodsDiscoveredSummary;
  contributions: ContributionWithRelations[];
}) {
  const [showForm, setShowForm] = useState(false);
  const lines = listGoodsLinesForItemName(item.itemName, contributions);

  return (
    <Card className="overflow-hidden shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-surface/30 px-4 py-4 sm:px-5">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-foreground">
            {item.itemName}
          </h2>
          <p className="mt-1 text-sm text-muted">
            No target yet · {item.contributionLineCount} contribution line
            {item.contributionLineCount === 1 ? "" : "s"}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant={showForm ? "secondary" : "primary"}
          onClick={() => setShowForm((v) => !v)}
        >
          <Target className="h-3.5 w-3.5" aria-hidden />
          {showForm ? "Cancel" : "Set target"}
        </Button>
      </div>

      <div className="space-y-5 px-4 py-5 sm:px-5">
        {item.totalContributed > 0 && (
          <p className="text-sm text-muted">
            Recorded so far:{" "}
            <strong className="text-foreground">
              {formatGoodsQuantity(item.totalContributed, "")}
            </strong>
          </p>
        )}

        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">By contributor (totals)</h3>
          {item.contributors.length > 0 ? (
            <ContributorQuantityTable contributors={item.contributors} showUnit={false} />
          ) : (
            <p className="text-sm text-muted">No contributor lines yet.</p>
          )}
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">
            All contribution lines ({lines.length})
          </h3>
          <GoodsContributionLinesTable lines={lines} />
        </div>

        {showForm && (
          <div className="rounded-lg border border-border bg-accent-soft/30 p-4">
            <p className="mb-3 text-sm font-medium text-foreground">
              Set target & unit for <strong>{item.itemName}</strong>
            </p>
            <GoodsCatalogForm defaultName={item.itemName} onDone={() => setShowForm(false)} />
          </div>
        )}
      </div>
    </Card>
  );
}