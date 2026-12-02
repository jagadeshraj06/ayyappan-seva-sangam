import { formatGoodsQuantity } from "@/lib/goods-tracking";
import type { GoodsContributorLine } from "@/lib/types";

export function ContributorQuantityTable({
  contributors,
  unit,
  showUnit = true,
}: {
  contributors: GoodsContributorLine[];
  unit?: string;
  showUnit?: boolean;
}) {
  if (contributors.length === 0) return null;

  const u = unit ?? "";

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-white">
      <div className="grid grid-cols-[1fr_auto] gap-4 border-b border-border bg-surface/60 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted">
        <span>Contributor</span>
        <span className="text-right">Quantity{u && showUnit ? ` (${u})` : ""}</span>
      </div>
      <ul className="divide-y divide-border">
        {contributors.map((c) => (
          <li
            key={c.contributorId}
            className="grid grid-cols-[1fr_auto] gap-4 px-4 py-2.5 text-sm transition-colors hover:bg-surface/50"
          >
            <span className="text-foreground">{c.contributorName}</span>
            <span className="text-right font-medium tabular-nums text-foreground">
              {c.quantity > 0
                ? showUnit && u
                  ? formatGoodsQuantity(c.quantity, u)
                  : c.quantity
                : "—"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}