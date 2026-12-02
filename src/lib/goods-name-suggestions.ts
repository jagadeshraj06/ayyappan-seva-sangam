import { normalizeGoodsItemName } from "@/lib/goods-tracking";
import type {
  ContributionWithRelations,
  GoodsCatalogItem,
} from "@/lib/types";

export type GoodsCatalogSuggestion = {
  id: string;
  name: string;
  target_quantity: number;
  unit: string;
};

export function collectOtherGoodsNames(
  goodsItems: GoodsCatalogItem[],
  contributions: ContributionWithRelations[]
): string[] {
  const catalogKeys = new Set(
    goodsItems.map((g) => normalizeGoodsItemName(g.name))
  );
  const seen = new Set<string>();
  const names: string[] = [];

  for (const c of contributions) {
    if (c.contribution_type !== "goods") continue;
    for (const line of c.contribution_items ?? []) {
      const display = line.item_name.trim();
      if (!display) continue;
      const key = normalizeGoodsItemName(display);
      if (catalogKeys.has(key)) continue;
      if (seen.has(key)) continue;
      seen.add(key);
      names.push(display);
    }
  }

  return names.sort((a, b) => a.localeCompare(b));
}

export function filterGoodsSuggestions(
  query: string,
  catalog: GoodsCatalogSuggestion[],
  otherNames: string[]
): {
  catalogHits: GoodsCatalogSuggestion[];
  otherHits: string[];
} {
  const q = query.trim();
  if (q.length < 1) {
    return { catalogHits: [], otherHits: [] };
  }

  const needle = normalizeGoodsItemName(q);

  const catalogHits = catalog.filter((g) =>
    normalizeGoodsItemName(g.name).includes(needle)
  );

  const catalogKeys = new Set(
    catalog.map((g) => normalizeGoodsItemName(g.name))
  );

  const otherHits = otherNames.filter((name) => {
    const key = normalizeGoodsItemName(name);
    if (catalogKeys.has(key)) return false;
    return key.includes(needle);
  });

  return { catalogHits, otherHits };
}

export function exactCatalogMatch(
  name: string,
  catalog: GoodsCatalogSuggestion[]
): GoodsCatalogSuggestion | undefined {
  const key = normalizeGoodsItemName(name);
  return catalog.find((g) => normalizeGoodsItemName(g.name) === key);
}