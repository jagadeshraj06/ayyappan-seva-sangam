"use client";

import { useState } from "react";
import { AppLink } from "@/lib/client-nav";
import { PaymentStatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ActionsMenu } from "@/components/ui/ActionsMenu";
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
  const [deleteId, setDeleteId] = useState<string | null>(null);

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

  const deleting = purchases.find((p) => p.id === deleteId);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] text-left text-sm">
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
              } ${p.is_due_soon && p.status !== "overdue" ? "bg-accent-soft/40" : ""}`}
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
              <td className="whitespace-nowrap px-4 py-3">
                <PaymentStatusBadge status={p.status} />
              </td>
              {showActions && (
                <td className="whitespace-nowrap px-4 py-3">
                  <ActionsMenu
                    title={p.item_name}
                    items={[
                      { label: "View", href: `/purchases/${p.id}` },
                      { label: "Edit", href: `/purchases/${p.id}/edit` },
                      ...(p.pending_amount > 0
                        ? [
                            {
                              label: "Add Payment",
                              href: `/purchases/${p.id}?pay=1`,
                              tone: "accent" as const,
                            },
                            {
                              label: "Mark as paid",
                              href: `/purchases/${p.id}?markPaid=1`,
                              tone: "accent" as const,
                            },
                          ]
                        : []),
                      {
                        label: "Delete",
                        tone: "danger" as const,
                        onClick: () => setDeleteId(p.id),
                      },
                    ]}
                  />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {deleting && (
        <DeletePurchaseButton
          id={deleting.id}
          itemName={deleting.item_name}
          hideTrigger
          open={!!deleteId}
          onOpenChange={(open) => {
            if (!open) setDeleteId(null);
          }}
        />
      )}
    </div>
  );
}
