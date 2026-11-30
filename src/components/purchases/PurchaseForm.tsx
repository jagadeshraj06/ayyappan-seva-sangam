"use client";

import { useState, useTransition } from "react";
import { useClientNav } from "@/lib/client-nav";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { useToast } from "@/components/ui/Toast";
import { createPurchase, updatePurchase } from "@/actions/purchases";
import type { PaymentMethod, PurchaseComputed } from "@/lib/types";
import { formatCurrency, todayISODate } from "@/lib/format";
import { useDataStore } from "@/lib/data-store";

const methodOptions = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "other", label: "Other" },
];

export function PurchaseForm({
  mode = "create",
  initial,
}: {
  mode?: "create" | "edit";
  initial?: PurchaseComputed;
}) {
  const { navigate, back } = useClientNav();
  const toast = useToast();
  const { refresh } = useDataStore();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [billInputKey, setBillInputKey] = useState(0);

  const [itemName, setItemName] = useState(initial?.item_name ?? "");
  const [vendorName, setVendorName] = useState(initial?.vendor_name ?? "");
  const [totalAmount, setTotalAmount] = useState(
    initial?.total_amount != null ? String(initial.total_amount) : ""
  );
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | "">("cash");
  const [purchaseDate, setPurchaseDate] = useState(
    initial?.purchase_date ?? todayISODate()
  );
  const [dueDate, setDueDate] = useState(initial?.due_date ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [billFile, setBillFile] = useState<File | null>(null);
  const [removeBill, setRemoveBill] = useState(false);

  const resetCreateForm = () => {
    setItemName("");
    setVendorName("");
    setTotalAmount("");
    setAmountPaid("");
    setPaymentMethod("cash");
    setPurchaseDate(todayISODate());
    setDueDate("");
    setNotes("");
    setBillFile(null);
    setRemoveBill(false);
    setBillInputKey((k) => k + 1);
    setError(null);
  };

  const totalNum = Number(totalAmount) || 0;
  const paidNum = Number(amountPaid) || 0;
  const pendingPreview =
    mode === "create" ? Math.max(0, totalNum - paidNum) : null;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      if (mode === "edit" && initial) {
        const result = await updatePurchase(
          initial.id,
          {
            item_name: itemName,
            vendor_name: vendorName,
            total_amount: totalNum,
            purchase_date: purchaseDate,
            due_date: dueDate || null,
            notes: notes || null,
          },
          billFile,
          removeBill
        );
        if (!result.success) {
          const message = result.error ?? "Failed to update";
          setError(message);
          toast.error(message);
          return;
        }
        await refresh();
        toast.success("Purchase updated.");
        navigate(`/purchases/${initial.id}`);
        return;
      }

      const result = await createPurchase(
        {
          item_name: itemName,
          vendor_name: vendorName,
          total_amount: totalNum,
          amount_paid: paidNum,
          payment_method: paidNum > 0 ? paymentMethod || null : null,
          purchase_date: purchaseDate,
          due_date: dueDate || null,
          notes: notes || null,
        },
        billFile
      );

      if (!result.success) {
        const message = result.error ?? "Failed to save";
        setError(message);
        toast.error(message);
        return;
      }
      await refresh();
      toast.success("Purchase saved. You can add another.");
      resetCreateForm();
    });
  };

  return (
    <form
      onSubmit={onSubmit}
      className="relative mx-auto max-w-2xl space-y-5"
      aria-busy={pending}
    >
      {error && <Alert variant="error">{error}</Alert>}
      {pending && (
        <Alert variant="info">
          Saving purchase… please wait. Do not close this page.
        </Alert>
      )}

      <fieldset disabled={pending} className="space-y-5 disabled:opacity-70">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Item / Product Name"
            required
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="e.g. Mic Set"
          />
          <Input
            label="Vendor / Shop Name"
            required
            value={vendorName}
            onChange={(e) => setVendorName(e.target.value)}
            placeholder="Shop or vendor"
          />
          <Input
            label="Total Purchase Amount (₹)"
            required
            type="number"
            min="0.01"
            step="0.01"
            value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
            placeholder="20000"
          />
          {mode === "create" ? (
            <Input
              label="Amount Paid (₹)"
              type="number"
              min="0"
              step="0.01"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              placeholder="0"
              hint="Leave 0 if nothing paid yet"
            />
          ) : (
            <div className="rounded-md border border-border bg-surface px-3 py-2.5 text-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                Already paid
              </p>
              <p className="mt-1 font-medium">
                {formatCurrency(initial?.amount_paid ?? 0)}
              </p>
              <p className="mt-1 text-xs text-muted">
                Add more payments from the purchase details page
              </p>
            </div>
          )}
          {mode === "create" && paidNum > 0 && (
            <Select
              label="Payment Method"
              required
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as PaymentMethod | "")
              }
              options={methodOptions}
            />
          )}
          <Input
            label="Purchase Date"
            required
            type="date"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
          />
          <Input
            label="Payment Due Date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            hint="Optional deadline for remaining balance"
          />
        </div>

        {pendingPreview != null && totalNum > 0 && (
          <div className="rounded-md border border-border bg-surface px-4 py-3 text-sm">
            <span className="text-muted">Pending after save: </span>
            <span className="font-medium text-foreground">
              {formatCurrency(pendingPreview)}
            </span>
          </div>
        )}

        <Textarea
          label="Notes / Description"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional details"
        />

        <div className="space-y-2">
          <Input
            key={billInputKey}
            label="Bill / Receipt"
            type="file"
            accept="image/*,application/pdf"
            onChange={(e) => {
              setBillFile(e.target.files?.[0] ?? null);
              setRemoveBill(false);
            }}
            hint="Optional · images or PDF · max 10 MB"
          />
          {mode === "edit" && initial?.bill_path && !removeBill && !billFile && (
            <label className="flex items-center gap-2 text-sm text-muted">
              <input
                type="checkbox"
                checked={removeBill}
                onChange={(e) => setRemoveBill(e.target.checked)}
              />
              Remove existing bill
            </label>
          )}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-2 pt-2">
        <Button type="submit" disabled={pending}>
          {pending
            ? "Saving… please wait"
            : mode === "edit"
              ? "Save changes"
              : "Save purchase"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={() => back()}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
