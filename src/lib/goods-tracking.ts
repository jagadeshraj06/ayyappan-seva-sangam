import type {
  ContributionWithRelations,
  GoodsCatalogItem,
  GoodsContributionLineDetail,
  GoodsContributorLine,
  GoodsTrackingRow,
} from "@/lib/types";

export function normalizeGoodsItemName(name: string): string {
  return name.trim().toLowerCase();
}

export function formatGoodsQuantity(
  quantity: number | null | undefined,
  unit: string | null | undefined
): string {
  if (quantity == null || Number.isNaN(Number(quantity))) return "—";
  const n = Number(quantity);
  const formatted = Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");
  const u = (unit ?? "").trim();
  return u ? `${formatted} ${u}` : formatted;
}

function lineMatchesCatalog(
  line: { goods_item_id?: string | null; item_name: string },
  catalog: GoodsCatalogItem
): boolean {
  if (line.goods_item_id && line.goods_item_id === catalog.id) return true;
  if (!line.goods_item_id) {
    return (
      normalizeGoodsItemName(line.item_name) === normalizeGoodsItemName(catalog.name)
    );
  }
  return false;
}

export function selectGoodsTracking(
  goodsItems: GoodsCatalogItem[],
  contributions: ContributionWithRelations[]
): GoodsTrackingRow[] {
  const goodsContributions = contributions.filter(
    (c) => c.contribution_type === "goods"
  );

  return goodsItems
    .map((gi) => {
      const byContributor = new Map<string, GoodsContributorLine>();
      let total = 0;
      let paidContributed = 0;
      let pendingContributed = 0;

      for (const c of goodsContributions) {
        const isPending = (c.status ?? "paid") === "pending";
        for (const line of c.contribution_items ?? []) {
          if (!lineMatchesCatalog(line, gi)) continue;
          const qty = Number(line.quantity ?? 0);
          if (!qty || qty <= 0) continue;
          total += qty;
          if (isPending) pendingContributed += qty;
          else paidContributed += qty;
          const existing = byContributor.get(c.contributor_id);
          if (existing) {
            existing.quantity += qty;
          } else {
            byContributor.set(c.contributor_id, {
              contributorId: c.contributor_id,
              contributorName: c.contributors.name,
              quantity: qty,
            });
          }
        }
      }

      const target = Number(gi.target_quantity);

      return {
        goodsItem: gi,
        targetQuantity: target,
        unit: gi.unit,
        totalContributed: total,
        paidContributed,
        pendingContributed,
        remaining: Math.max(0, target - total),
        contributors: [...byContributor.values()].sort((a, b) =>
          a.contributorName.localeCompare(b.contributorName)
        ),
      };
    })
    .sort((a, b) => a.goodsItem.name.localeCompare(b.goodsItem.name));
}

/** Goods line items in contributions that are not yet in the catalog (no target set). */
export type GoodsDiscoveredSummary = {
  itemName: string;
  totalContributed: number;
  contributors: GoodsContributorLine[];
  contributionLineCount: number;
};

export function discoverGoodsNotInCatalog(
  goodsItems: GoodsCatalogItem[],
  contributions: ContributionWithRelations[]
): GoodsDiscoveredSummary[] {
  const catalogNames = new Set(
    goodsItems.map((g) => normalizeGoodsItemName(g.name))
  );
  const byName = new Map<
    string,
    { displayName: string; total: number; byContributor: Map<string, GoodsContributorLine>; lines: number }
  >();

  for (const c of contributions) {
    if (c.contribution_type !== "goods") continue;
    for (const line of c.contribution_items ?? []) {
      const displayName = line.item_name.trim();
      if (!displayName) continue;
      const key = normalizeGoodsItemName(displayName);
      if (catalogNames.has(key)) continue;

      let bucket = byName.get(key);
      if (!bucket) {
        bucket = {
          displayName,
          total: 0,
          byContributor: new Map(),
          lines: 0,
        };
        byName.set(key, bucket);
      }
      bucket.lines += 1;
      const qty = Number(line.quantity ?? 0);
      if (qty > 0) bucket.total += qty;

      const existing = bucket.byContributor.get(c.contributor_id);
      if (existing) {
        if (qty > 0) existing.quantity += qty;
      } else {
        bucket.byContributor.set(c.contributor_id, {
          contributorId: c.contributor_id,
          contributorName: c.contributors.name,
          quantity: qty > 0 ? qty : 0,
        });
      }
    }
  }

  return [...byName.values()]
    .map((b) => ({
      itemName: b.displayName,
      totalContributed: b.total,
      contributors: [...b.byContributor.values()].sort((a, b) =>
        a.contributorName.localeCompare(b.contributorName)
      ),
      contributionLineCount: b.lines,
    }))
    .sort((a, b) => a.itemName.localeCompare(b.itemName));
}

function lineMatchesName(
  line: { item_name: string },
  itemName: string
): boolean {
  return normalizeGoodsItemName(line.item_name) === normalizeGoodsItemName(itemName);
}

export function listGoodsLinesForCatalogItem(
  catalog: GoodsCatalogItem,
  contributions: ContributionWithRelations[]
): GoodsContributionLineDetail[] {
  const lines: GoodsContributionLineDetail[] = [];

  for (const c of contributions) {
    if (c.contribution_type !== "goods") continue;
    for (const line of c.contribution_items ?? []) {
      if (!lineMatchesCatalog(line, catalog)) continue;
      lines.push({
        lineId: line.id,
        contributionId: c.id,
        contributionDate: c.contribution_date,
        contributorName: c.contributors.name,
        quantity: line.quantity != null ? Number(line.quantity) : null,
        status: c.status,
      });
    }
  }

  return lines.sort(
    (a, b) =>
      b.contributionDate.localeCompare(a.contributionDate) ||
      a.contributorName.localeCompare(b.contributorName)
  );
}

export function listGoodsLinesForItemName(
  itemName: string,
  contributions: ContributionWithRelations[]
): GoodsContributionLineDetail[] {
  const lines: GoodsContributionLineDetail[] = [];

  for (const c of contributions) {
    if (c.contribution_type !== "goods") continue;
    for (const line of c.contribution_items ?? []) {
      if (!lineMatchesName(line, itemName)) continue;
      lines.push({
        lineId: line.id,
        contributionId: c.id,
        contributionDate: c.contribution_date,
        contributorName: c.contributors.name,
        quantity: line.quantity != null ? Number(line.quantity) : null,
        status: c.status,
      });
    }
  }

  return lines.sort(
    (a, b) =>
      b.contributionDate.localeCompare(a.contributionDate) ||
      a.contributorName.localeCompare(b.contributorName)
  );
}