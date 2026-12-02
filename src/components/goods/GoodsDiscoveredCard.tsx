"use client";

import { useState } from "react";
import { ChevronDown, Target } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { GoodsCatalogForm } from "@/components/goods/GoodsCatalogForm";
import { ContributorQuantityTable } from "@/components/goods/ContributorQuantityTable";
import { formatGoodsQuantity } from "@/lib/goods-tracking";
import type { GoodsDiscoveredSummary } from "@/lib/goods-tracking";

export function GoodsDiscoveredCard({ item }: { item: GoodsDiscoveredSummary }) {
  const [showForm, setShowForm] = useState(false);
  const [listOpen, setListOpen] = useState(false);

  const hasQuantities = item.totalContributed > 0;
  const missingQty = item.contributors.some((c) => c.quantity <= 0);

  return (
    <Card className="overflow-hidden shadow-sm transition-shadow hover:shadow-md">
      <div className="border-b border-border bg-surface/30 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-foreground">
              {item.itemName}
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-muted ring-1 ring-border">
                {item.contributionLineCount} line
                {item.contributionLineCount === 1 ? "" : "s"}
              </span>
              {hasQuantities && (
                <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
                  {formatGoodsQuantity(item.totalContributed, "")} recorded
                </span>
              )}
              {missingQty && (
                <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-0.5 text-xs text-muted ring-1 ring-border">
                  Some lines missing qty
                </span>
              )}
            </div>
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
      </div>

      {item.contributors.length > 0 && (
        <div className="px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={() => setListOpen((v) => !v)}
            className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm font-medium text-foreground hover:bg-surface"
          >
            <span>
              {item.contributors.length} contributor
              {item.contributors.length === 1 ? "" : "s"}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-muted transition-transform ${listOpen ? "rotate-180" : ""}`}
              aria-hidden
            />
          </button>
          {listOpen && (
            <div className="mt-2">
              <ContributorQuantityTable
                contributors={item.contributors}
                showUnit={false}
              />
            </div>
          )}
        </div>
      )}

      {showForm && (
        <div className="border-t border-border bg-accent-soft/30 px-4 py-4 sm:px-5">
          <p className="mb-3 text-sm font-medium text-foreground">
            Set target & unit for <strong>{item.itemName}</strong>
          </p>
          <GoodsCatalogForm
            defaultName={item.itemName}
            onDone={() => setShowForm(false)}
          />
        </div>
      )}
    </Card>
  );
}