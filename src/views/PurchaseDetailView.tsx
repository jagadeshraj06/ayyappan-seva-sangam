"use client";

import { AppLink, useParams } from "@/lib/client-nav";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PaymentStatusBadge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { DeletePurchaseButton } from "@/components/purchases/DeletePurchaseButton";
import { PaymentProgress } from "@/components/purchases/PaymentProgress";
import { PurchasePaymentPanel } from "@/components/purchases/PurchasePaymentPanel";
import { useDataStore } from "@/lib/data-store";
import { formatCurrency, formatDate } from "@/lib/format";

export function PurchaseDetailView() {
  const params = useParams<{ id: string }>();
  const { getPurchase } = useDataStore();
  const purchase = getPurchase(params.id);

  if (!purchase) {
    return (
      <div className="space-y-2">
        <p className="font-medium">Purchase not found</p>
        <AppLink href="/purchases" className="text-sm text-accent hover:underline">Back to purchases</AppLink>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={purchase.item_name}
        description={purchase.vendor_name}
        actions={
          <>
            <AppLink
              href={`/purchases/${params.id}/edit`}
              className="inline-block cursor-pointer"
            >
              <Button variant="secondary">Edit</Button>
            </AppLink>
            <DeletePurchaseButton
              id={params.id}
              itemName={purchase.item_name}
              variant="button"
            />
          </>
        }
      />

      {purchase.status === "overdue" && (
        <div className="mb-6">
          <Alert variant="error">
            This purchase is overdue. Pending balance:{" "}
            {formatCurrency(purchase.pending_amount)}
            {purchase.due_date ? ` · due ${formatDate(purchase.due_date)}` : ""}
          </Alert>
        </div>
      )}

      {purchase.is_due_soon && purchase.status !== "overdue" && (
        <div className="mb-6">
          <Alert variant="info">
            Payment deadline is approaching
            {purchase.due_date ? ` (${formatDate(purchase.due_date)})` : ""}.
            Remaining: {formatCurrency(purchase.pending_amount)}
          </Alert>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-5 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <PaymentStatusBadge status={purchase.status} />
          </div>

          <PaymentProgress
            total={purchase.total_amount}
            paid={purchase.amount_paid}
          />

          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">
                Total amount
              </dt>
              <dd className="mt-1 font-medium">
                {formatCurrency(purchase.total_amount)}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">
                Amount paid
              </dt>
              <dd className="mt-1 font-medium">
                {formatCurrency(purchase.amount_paid)}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">
                Remaining balance
              </dt>
              <dd className="mt-1 font-medium text-accent">
                {formatCurrency(purchase.pending_amount)}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">
                Purchase date
              </dt>
              <dd className="mt-1">{formatDate(purchase.purchase_date)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">
                Payment deadline
              </dt>
              <dd
                className={`mt-1 ${
                  purchase.status === "overdue" ? "font-medium text-danger" : ""
                }`}
              >
                {purchase.due_date ? formatDate(purchase.due_date) : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">
                Vendor
              </dt>
              <dd className="mt-1">{purchase.vendor_name}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs uppercase tracking-wide text-muted">
                Notes
              </dt>
              <dd className="mt-1">{purchase.notes || "—"}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs uppercase tracking-wide text-muted">
                Bill / Receipt
              </dt>
              <dd className="mt-1">
                {purchase.bill_url ? (
                  <a
                    href={purchase.bill_url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-accent hover:underline"
                  >
                    View uploaded bill
                  </a>
                ) : (
                  "—"
                )}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="p-5 sm:p-6">
          <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
            <PurchasePaymentPanel
              purchaseId={purchase.id}
              pendingAmount={purchase.pending_amount}
              payments={purchase.purchase_payments}
              receiptUrls={purchase.payment_receipt_urls}
            />
          </Suspense>
        </Card>
      </div>
    </div>
  );
}
