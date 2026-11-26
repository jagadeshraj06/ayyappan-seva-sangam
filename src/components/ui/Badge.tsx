import type {
  ContributionStatus,
  ContributionType,
  PaymentStatus,
} from "@/lib/types";
import {
  formatContributionStatus,
  formatPaymentStatus,
} from "@/lib/format";

export function TypeBadge({ type }: { type: ContributionType }) {
  const isMoney = type === "money";
  return (
    <span
      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${
        isMoney
          ? "bg-accent-soft text-accent"
          : "bg-surface text-muted border border-border"
      }`}
    >
      {isMoney ? "Money" : "Goods"}
    </span>
  );
}

export function ContributionStatusBadge({
  status,
}: {
  status: ContributionStatus | null | undefined;
}) {
  const value = status === "pending" ? "pending" : "paid";
  return (
    <span
      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${
        value === "pending"
          ? "bg-surface text-muted border border-border"
          : "bg-success-soft text-success"
      }`}
    >
      {formatContributionStatus(value)}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const styles: Record<PaymentStatus, string> = {
    paid: "bg-success-soft text-success",
    partially_paid: "bg-accent-soft text-accent",
    pending: "bg-surface text-muted border border-border",
    overdue: "bg-danger-soft text-danger",
  };

  return (
    <span
      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      {formatPaymentStatus(status)}
    </span>
  );
}
