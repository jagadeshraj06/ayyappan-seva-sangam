import {
  discoverGoodsNotInCatalog,
  normalizeGoodsItemName,
  selectGoodsTracking,
} from "@/lib/goods-tracking";
import type { GoodsDiscoveredSummary } from "@/lib/goods-tracking";
import type {
  ContributionWithRelations,
  GoodsCatalogItem,
  GoodsTrackingRow,
} from "@/lib/types";

export type GoodsSelection =
  | { kind: "catalog"; row: GoodsTrackingRow }
  | { kind: "discovered"; item: GoodsDiscoveredSummary };

export const GOODS_SELECT_PLACEHOLDER = "";

export function catalogOptionValue(id: string): string {
  return `c:${id}`;
}

export function discoveredOptionValue(itemName: string): string {
  return `d:${normalizeGoodsItemName(itemName)}`;
}

export function buildGoodsSelectOptions(
  rows: GoodsTrackingRow[],
  discovered: GoodsDiscoveredSummary[]
): { value: string; label: string }[] {
  const options: { value: string; label: string }[] = [
    { value: GOODS_SELECT_PLACEHOLDER, label: "Choose a goods item…" },
  ];

  for (const row of rows) {
    options.push({
      value: catalogOptionValue(row.goodsItem.id),
      label: row.goodsItem.name,
    });
  }

  for (const item of discovered) {
    options.push({
      value: discoveredOptionValue(item.itemName),
      label: item.itemName,
    });
  }

  return options;
}

export function resolveGoodsSelection(
  value: string,
  rows: GoodsTrackingRow[],
  discovered: GoodsDiscoveredSummary[]
): GoodsSelection | null {
  if (!value || value === GOODS_SELECT_PLACEHOLDER) return null;

  if (value.startsWith("c:")) {
    const id = value.slice(2);
    const row = rows.find((r) => r.goodsItem.id === id);
    return row ? { kind: "catalog", row } : null;
  }

  if (value.startsWith("d:")) {
    const key = value.slice(2);
    const item = discovered.find(
      (d) => normalizeGoodsItemName(d.itemName) === key
    );
    return item ? { kind: "discovered", item } : null;
  }

  return null;
}

export function goodsTrackingLists(
  goodsItems: GoodsCatalogItem[],
  contributions: ContributionWithRelations[]
) {
  const rows = selectGoodsTracking(goodsItems, contributions);
  const discovered = discoverGoodsNotInCatalog(goodsItems, contributions);
  return { rows, discovered };
}

export function defaultGoodsSelectValue(
  rows: GoodsTrackingRow[],
  discovered: GoodsDiscoveredSummary[]
): string {
  if (rows.length > 0) return catalogOptionValue(rows[0].goodsItem.id);
  if (discovered.length > 0) return discoveredOptionValue(discovered[0].itemName);
  return GOODS_SELECT_PLACEHOLDER;
}