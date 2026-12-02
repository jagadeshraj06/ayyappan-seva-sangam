import { AppLink } from "@/lib/client-nav";
import { formatDate } from "@/lib/format";
import { formatGoodsQuantity } from "@/lib/goods-tracking";
import type { GoodsContributionLineDetail } from "@/lib/types";

export function GoodsContributionLinesTable({
  lines,
  unit,
}: {
  lines: GoodsContributionLineDetail[];
  unit?: string;
}) {
  if (lines.length === 0) {
    return <p className="text-sm text-muted">No contribution lines for this item yet.</p>;
  }

  const u = unit ?? "";

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-white">
      <table className="w-full min-w-[420px] text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-surface/60 text-xs font-semibold uppercase tracking-wide text-muted">
            <th className="px-4 py-2.5 font-semibold">Date</th>
            <th className="px-4 py-2.5 font-semibold">Contributor</th>
            <th className="px-4 py-2.5 text-right font-semibold">
              Qty{u ? ` (${u})` : ""}
            </th>
            <th className="px-4 py-2.5 font-semibold">Status</th>
            <th className="px-4 py-2.5 font-semibold" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {lines.map((line) => (
            <tr key={line.lineId} className="hover:bg-surface/40">
              <td className="px-4 py-2.5 tabular-nums text-foreground">
                {formatDate(line.contributionDate)}
              </td>
              <td className="px-4 py-2.5 text-foreground">{line.contributorName}</td>
              <td className="px-4 py-2.5 text-right font-medium tabular-nums text-foreground">
                {line.quantity != null && line.quantity > 0
                  ? u
                    ? formatGoodsQuantity(line.quantity, u)
                    : line.quantity
                  : "—"}
              </td>
              <td className="px-4 py-2.5">
                <StatusPill status={line.status} />
              </td>
              <td className="px-4 py-2.5 text-right">
                <AppLink
                  href={`/contributions/${line.contributionId}`}
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  View
                </AppLink>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatusPill({ status }: { status: "paid" | "pending" }) {
  const paid = status === "paid";
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
        paid ? "bg-success-soft text-success" : "bg-surface text-muted ring-1 ring-border"
      }`}
    >
      {paid ? "Paid" : "Pending"}
    </span>
  );
}