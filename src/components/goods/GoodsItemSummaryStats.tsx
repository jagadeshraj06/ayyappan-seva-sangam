import { StatCard } from "@/components/ui/Card";
import { formatGoodsQuantity } from "@/lib/goods-tracking";
import type { GoodsSelection } from "@/lib/goods-selection";

export function GoodsItemSummaryStats({ selection }: { selection: GoodsSelection }) {
  if (selection.kind === "catalog") {
    const { row } = selection;
    const pct =
      row.targetQuantity > 0
        ? Math.min(100, Math.round((row.totalContributed / row.targetQuantity) * 100))
        : 0;

    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Target"
          value={formatGoodsQuantity(row.targetQuantity, row.unit)}
        />
        <StatCard
          label="Contributed"
          value={formatGoodsQuantity(row.totalContributed, row.unit)}
          hint={
            row.pendingContributed > 0
              ? `${formatGoodsQuantity(row.paidContributed, row.unit)} paid · ${formatGoodsQuantity(row.pendingContributed, row.unit)} pending`
              : `${row.contributors.length} contributor${row.contributors.length === 1 ? "" : "s"}`
          }
        />
        <StatCard
          label="Remaining"
          value={formatGoodsQuantity(row.remaining, row.unit)}
        />
        <StatCard label="Progress" value={`${pct}%`} hint="Toward target" />
      </div>
    );
  }

  const { item } = selection;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Recorded"
        value={
          item.totalContributed > 0
            ? formatGoodsQuantity(item.totalContributed, "")
            : "—"
        }
        hint="No target set yet"
      />
      <StatCard
        label="Contribution lines"
        value={String(item.contributionLineCount)}
      />
      <StatCard
        label="Contributors"
        value={String(item.contributors.length)}
      />
      <StatCard label="Target" value="Not set" hint="Set target to track progress" />
    </div>
  );
}