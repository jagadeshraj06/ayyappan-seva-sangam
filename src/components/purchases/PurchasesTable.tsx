import { AppLink } from "@/lib/client-nav";
import { PaymentStatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { DeletePurchaseButton } from "./DeletePurchaseButton";
import type { PurchaseComputed } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/format";

export function PurchasesTable({
  purchases,
  showActions = true,
}: {
  purchases: PurchaseComputed[];
  showActions?: boolean;
}) {
  if (purchases.length === 0) {
    return (
      <EmptyState
        title="No purchases found"
        description="Try adjusting filters or add a new purchase."
        action={
          <AppLink
            href="/purchases/new"
            className="text-sm font-medium text-accent hover:underline"
          >
            + Add Purchase
          </AppLink>
        }
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[960px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
            <th className="px-4 py-3 font-medium">Item</th>
            <th className="px-4 py-3 font-medium">Vendor</th>
            <th className="px-4 py-3 font-medium">Purchase Date</th>
            <th className="px-4 py-3 font-medium">Total</th>
            <th className="px-4 py-3 font-medium">Paid</th>
            <th className="px-4 py-3 font-medium">Pending</th>
            <th className="px-4 py-3 font-medium">Due Date</th>
            <th className="px-4 py-3 font-medium">Status</th>
            {showActions && (
              <th className="px-4 py-3 font-medium">Actions</th>
            )}
          </tr>
        </thead>
        <tbody>
          {purchases.map((p) => (
            <tr
              key={p.id}
              className={`border-b border-border last:border-0 hover:bg-surface/60 ${
                p.status === "overdue" ? "bg-danger-soft/40" : ""
              } ${p.is_due_soon ? "bg-accent-soft/40" : ""}`}
            >
              <td className="px-4 py-3 font-medium text-foreground">
                <AppLink
                  href={`/purchases/${p.id}`}
                  className="hover:text-accent hover:underline"
                >
                  {p.item_name}
                </AppLink>
              </td>
              <td className="px-4 py-3 text-muted">{p.vendor_name}</td>
              <td className="whitespace-nowrap px-4 py-3">
                {formatDate(p.purchase_date)}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                {formatCurrency(p.total_amount)}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                {formatCurrency(p.amount_paid)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-medium">
                {formatCurrency(p.pending_amount)}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                {p.due_date ? (
                  <span
                    className={
                      p.status === "overdue"
                        ? "font-medium text-danger"
                        : p.is_due_soon
                          ? "font-medium text-accent"
                          : ""
                    }
                  >
                    {formatDate(p.due_date)}
                  </span>
                ) : (
                  "—"
                )}
              </td>
              <td className="px-4 py-3">
                <PaymentStatusBadge status={p.status} />
              </td>
              {showActions && (
                <td className="whitespace-nowrap px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <AppLink
                      href={`/purchases/${p.id}`}
                      className="text-muted hover:text-foreground hover:underline"
                    >
                      View
                    </AppLink>
                    <span className="text-border-strong">·</span>
                    <AppLink
                      href={`/purchases/${p.id}/edit`}
                      className="text-muted hover:text-foreground hover:underline"
                    >
                      Edit
                    </AppLink>
                    {p.pending_amount > 0 && (
                      <>
                        <span className="text-border-strong">·</span>
                        <AppLink
                          href={`/purchases/${p.id}?pay=1`}
                          className="text-accent hover:underline"
                        >
                          Add Payment
                        </AppLink>
                      </>
                    )}
                    <span className="text-border-strong">·</span>
                    <DeletePurchaseButton id={p.id} itemName={p.item_name} />
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
