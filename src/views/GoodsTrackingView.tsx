"use client";

import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, StatCard } from "@/components/ui/Card";
import { GoodsItemPicker } from "@/components/goods/GoodsItemPicker";
import { AppLink } from "@/lib/client-nav";
import { Button } from "@/components/ui/Button";
import { useDataStore } from "@/lib/data-store";
import { GoodsCatalogForm } from "@/components/goods/GoodsCatalogForm";
import { GoodsSelectedDetail } from "@/components/goods/GoodsSelectedDetail";
import { GoodsItemSummaryStats } from "@/components/goods/GoodsItemSummaryStats";
import { Alert } from "@/components/ui/Alert";
import {
  buildGoodsSelectOptions,
  defaultGoodsSelectValue,
  goodsTrackingLists,
  GOODS_SELECT_PLACEHOLDER,
  resolveGoodsSelection,
} from "@/lib/goods-selection";

export function GoodsTrackingView() {
  const {
    contributions,
    goodsItems,
    goodsTrackingReady,
    loading,
    error,
  } = useDataStore();
  const [showForm, setShowForm] = useState(false);
  const [selectedValue, setSelectedValue] = useState(GOODS_SELECT_PLACEHOLDER);

  const { rows, discovered } = useMemo(
    () => goodsTrackingLists(goodsItems, contributions),
    [goodsItems, contributions]
  );

  const options = useMemo(
    () => buildGoodsSelectOptions(rows, discovered),
    [rows, discovered]
  );

  const selection = useMemo(
    () => resolveGoodsSelection(selectedValue, rows, discovered),
    [selectedValue, rows, discovered]
  );

  const hasItems = rows.length > 0 || discovered.length > 0;

  const selectedLabel = useMemo(() => {
    if (!selection) return null;
    return selection.kind === "catalog"
      ? selection.row.goodsItem.name
      : selection.item.itemName;
  }, [selection]);

  useEffect(() => {
    if (selectedValue !== GOODS_SELECT_PLACEHOLDER) {
      const stillValid = resolveGoodsSelection(selectedValue, rows, discovered);
      if (stillValid) return;
    }
    if (hasItems) {
      setSelectedValue(defaultGoodsSelectValue(rows, discovered));
    } else {
      setSelectedValue(GOODS_SELECT_PLACEHOLDER);
    }
  }, [rows, discovered, hasItems, selectedValue]);

  return (
    <div className="pb-8">
      <PageHeader
        title="Goods quantity tracking"
        description="Pick an item to see its target, progress, and every contribution line"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => setShowForm((v) => !v)}>
              {showForm ? "Hide form" : "+ Add item"}
            </Button>
            <AppLink href="/contributions/new" className="inline-block cursor-pointer">
              <Button variant="secondary">Add contribution</Button>
            </AppLink>
          </div>
        }
      />

      {error && (
        <div className="mb-6">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      {!goodsTrackingReady && (
        <div className="mb-6">
          <Alert variant="info">
            Goods tracking needs a one-time database update. Run{" "}
            <code className="text-xs">supabase/migrations/004_goods_tracking.sql</code>{" "}
            in the Supabase SQL editor. Until then, contributions and the rest of the
            app keep working as before.
          </Alert>
        </div>
      )}

      {showForm && (
        <Card className="mb-8 overflow-hidden shadow-sm">
          <div className="border-b border-border bg-surface/40 px-5 py-3">
            <p className="text-sm font-semibold text-foreground">New goods item</p>
            <p className="text-xs text-muted">Name, target quantity, and unit (kg, pcs, etc.)</p>
          </div>
          <div className="p-5">
            <GoodsCatalogForm
              onDone={() => {
                setShowForm(false);
              }}
            />
          </div>
        </Card>
      )}

      {loading && contributions.length === 0 ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : !hasItems ? (
        <Card className="p-10 text-center shadow-sm">
          <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-foreground">
            No goods tracked yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Add a target with <strong className="text-foreground">Add item</strong>, or
            record goods on{" "}
            <AppLink href="/contributions/new" className="font-semibold text-accent hover:underline">
              Add contribution
            </AppLink>
            .
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card className="p-4 shadow-sm sm:p-5">
            <GoodsItemPicker
              value={selectedValue}
              onChange={setSelectedValue}
              options={options}
            />
            <p className="mt-2 text-xs text-muted">
              Items with a target show progress; others appear from contribution lines until
              you set a target.
            </p>
          </Card>

          {selection ? (
            <>
              <div>
                <p className="mb-3 text-sm font-medium text-muted">
                  Summary for{" "}
                  <span className="font-semibold text-foreground">{selectedLabel}</span>
                </p>
                <GoodsItemSummaryStats selection={selection} />
              </div>
              <GoodsSelectedDetail selection={selection} contributions={contributions} />
            </>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <StatCard label="Items with targets" value={String(rows.length)} />
                <StatCard
                  label="Awaiting targets"
                  value={String(discovered.length)}
                  hint="From contribution lines"
                />
                <StatCard
                  label="Goods contributions"
                  value={String(contributions.filter((c) => c.contribution_type === "goods").length)}
                />
              </div>
              <Card className="p-8 text-center shadow-sm">
                <p className="text-sm text-muted">
                  Select a goods item from the dropdown to view full details.
                </p>
              </Card>
            </>
          )}
        </div>
      )}
    </div>
  );
}