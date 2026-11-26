"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useClientNav, useSearchParams } from "@/lib/client-nav";
import { AddPaymentForm } from "./AddPaymentForm";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/Modal";
import {
  addPurchasePayment,
  deletePurchasePayment,
} from "@/actions/purchases";
import type { PurchasePayment } from "@/lib/types";
import {
  formatCurrency,
  formatDate,
  formatPaymentMethod,
  todayISODate,
} from "@/lib/format";
import { useDataStore } from "@/lib/data-store";

export function PurchasePaymentPanel({
  purchaseId,
  pendingAmount,
  payments,
  receiptUrls,
}: {
  purchaseId: string;
  pendingAmount: number;
  payments: PurchasePayment[];
  receiptUrls?: Record<string, string | null>;
}) {
  const searchParams = useSearchParams();
  const { navigate } = useClientNav();
  const { refresh } = useDataStore();
  const [showForm, setShowForm] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [markingPaid, setMarkingPaid] = useState(false);
  const autoMarkRef = useRef(false);

  const markAsPaid = () => {
    if (pendingAmount <= 0 || markingPaid) return;
    setError(null);
    setMarkingPaid(true);
    startTransition(async () => {
      const result = await addPurchasePayment({
        purchase_id: purchaseId,
        amount: pendingAmount,
        payment_date: todayISODate(),
        payment_method: "cash",
        notes: "Marked as paid (full remaining balance)",
        allow_overpay: false,
        confirm_duplicate: false,
      });
      setMarkingPaid(false);
      if (!result.success) {
        setError(result.error ?? "Failed to mark as paid");
        return;
      }
      setShowForm(false);
      await refresh();
      navigate(`/purchases/${purchaseId}`, { replace: true });
    });
  };

  useEffect(() => {
    if (searchParams.get("pay") === "1") {
      setShowForm(true);
    }
  }, [searchParams]);

  useEffect(() => {
    if (
      searchParams.get("markPaid") === "1" &&
      pendingAmount > 0 &&
      !autoMarkRef.current
    ) {
      autoMarkRef.current = true;
      markAsPaid();
    }
    // intentionally only react to query + pending amount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, pendingAmount]);

  const onDelete = () => {
    if (!deleteId) return;
    setError(null);
    startTransition(async () => {
      const result = await deletePurchasePayment(deleteId);
      if (!result.success) {
        setError(result.error ?? "Failed to delete payment");
        return;
      }
      setDeleteId(null);
      await refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold">
          Payment history
        </h3>
        {pendingAmount > 0 && (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={showForm ? "secondary" : "primary"}
              onClick={() => setShowForm((v) => !v)}
            >
              {showForm ? "Hide form" : "+ Add Payment"}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={markingPaid || pending}
              onClick={markAsPaid}
            >
              {markingPaid ? "Updating…" : "Mark as paid"}
            </Button>
          </div>
        )}
      </div>

      {showForm && pendingAmount > 0 && (
        <div className="rounded-md border border-border bg-surface p-4">
          <AddPaymentForm
            purchaseId={purchaseId}
            pendingAmount={pendingAmount}
            onDone={() => setShowForm(false)}
          />
        </div>
      )}

      {payments.length === 0 ? (
        <p className="text-sm text-muted">No payments recorded yet.</p>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {payments.map((p) => {
            const url = receiptUrls?.[p.id];
            return (
              <li
                key={p.id}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium">{formatCurrency(Number(p.amount))}</p>
                  <p className="text-sm text-muted">
                    {formatDate(p.payment_date)} ·{" "}
                    {formatPaymentMethod(p.payment_method)}
                    {p.notes ? ` · ${p.notes}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  {url && (
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="cursor-pointer text-accent hover:underline"
                    >
                      Receipt
                    </a>
                  )}
                  <button
                    type="button"
                    className="cursor-pointer text-danger hover:underline"
                    onClick={() => setDeleteId(p.id)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmModal
        open={!!deleteId}
        title="Delete payment?"
        description="Remove this payment record? Totals will recalculate automatically."
        loading={pending}
        onConfirm={onDelete}
        onCancel={() => {
          if (!pending) {
            setDeleteId(null);
            setError(null);
          }
        }}
      />
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
