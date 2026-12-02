import { formatGoodsQuantity } from "@/lib/goods-tracking";

export function GoodsQuantityProgress({
  target,
  contributed,
  unit,
  showLabels = true,
}: {
  target: number;
  contributed: number;
  unit: string;
  showLabels?: boolean;
}) {
  const pct =
    target > 0 ? Math.min(100, Math.round((contributed / target) * 1000) / 10) : 0;
  const complete = pct >= 100;

  return (
    <div className="rounded-lg border border-border bg-surface/40 p-4">
      {showLabels && (
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              Progress
            </p>
            <p className="mt-0.5 font-[family-name:var(--font-display)] text-lg font-semibold text-foreground">
              {formatGoodsQuantity(contributed, unit)}
              <span className="text-sm font-normal text-muted">
                {" "}
                / {formatGoodsQuantity(target, unit)}
              </span>
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-sm font-bold tabular-nums ${
              complete
                ? "bg-success-soft text-success"
                : "bg-accent-soft text-accent"
            }`}
          >
            {pct}%
          </span>
        </div>
      )}
      <div className="h-3 overflow-hidden rounded-full bg-white shadow-inner ring-1 ring-border">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${
            complete ? "bg-success" : pct > 0 ? "bg-accent" : "bg-border"
          }`}
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  );
}