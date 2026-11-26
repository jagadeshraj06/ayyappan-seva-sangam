import { formatCurrency } from "@/lib/format";

export function PaymentProgress({
  total,
  paid,
}: {
  total: number;
  paid: number;
}) {
  const pct =
    total > 0 ? Math.min(100, Math.round((paid / total) * 1000) / 10) : 0;

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs text-muted">
        <span>
          {formatCurrency(paid)} of {formatCurrency(total)} paid
        </span>
        <span className="font-medium text-foreground">{pct}%</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-surface">
        <div
          className={`h-full rounded-full transition-all ${
            pct >= 100 ? "bg-success" : pct > 0 ? "bg-accent" : "bg-border"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
