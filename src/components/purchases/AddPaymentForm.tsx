"use client";

import { useState, useTransition } from "react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { ConfirmModal } from "@/components/ui/Modal";
import { addPurchasePayment } from "@/actions/purchases";
import type { PaymentMethod } from "@/lib/types";
import { formatCurrency, todayISODate } from "@/lib/format";
import { useDataStore } from "@/lib/data-store";

const methodOptions = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "other", label: "Other" },
];

export function AddPaymentForm({
  purchaseId,
  pendingAmount,
  onDone,
}: {
  purchaseId: string;
  pendingAmount: number;
  onDone?: () => void;
}) {
  const { refresh } = useDataStore();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState(
    pendingAmount > 0 ? String(pendingAmount) : ""
  );
  const [paymentDate, setPaymentDate] = useState(todayISODate());
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [notes, setNotes] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [allowOverpay, setAllowOverpay] = useState(false);
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);
  const [overpayOpen, setOverpayOpen] = useState(false);
  const [duplicateOpen, setDuplicateOpen] = useState(false);

  const submit = (opts?: {
    allow_overpay?: boolean;
    confirm_duplicate?: boolean;
  }) => {
    setError(null);
    startTransition(async () => {
      const result = await addPurchasePayment(
        {
          purchase_id: purchaseId,
          amount: Number(amount),
          payment_date: paymentDate,
          payment_method: method,
          notes: notes || null,
          allow_overpay: opts?.allow_overpay ?? allowOverpay,
          confirm_duplicate: opts?.confirm_duplicate ?? confirmDuplicate,
        },
        receiptFile
      );

      if (!result.success) {
        if (result.data?.requiresOverpayConfirm) {
          setOverpayOpen(true);
          return;
        }
        if (result.data?.requiresDuplicateConfirm) {
          setDuplicateOpen(true);
          return;
        }
        setError(result.error ?? "Failed to save payment");
        return;
      }

      setOverpayOpen(false);
      setDuplicateOpen(false);
      setAllowOverpay(false);
      setConfirmDuplicate(false);
      setAmount("");
      setNotes("");
      setReceiptFile(null);
      await refresh();
      onDone?.();
    });
  };

  return (
    <div className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}

      <p className="text-sm text-muted">
        Pending balance:{" "}
        <span className="font-medium text-foreground">
          {formatCurrency(pendingAmount)}
        </span>
      </p>

      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Input
          label="Payment Amount (₹)"
          required
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Input
          label="Payment Date"
          required
          type="date"
          value={paymentDate}
          onChange={(e) => setPaymentDate(e.target.value)}
        />
        <Select
          label="Payment Method"
          required
          value={method}
          onChange={(e) => setMethod(e.target.value as PaymentMethod)}
          options={methodOptions}
        />
        <Input
          label="Receipt"
          type="file"
          accept="image/*,application/pdf"
          onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
          hint="Optional"
        />
        <div className="sm:col-span-2">
          <Textarea
            label="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional"
          />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Record payment"}
          </Button>
        </div>
      </form>

      <ConfirmModal
        open={overpayOpen}
        title="Payment exceeds pending balance"
        description={`This payment is more than the pending ${formatCurrency(pendingAmount)}. Save it anyway?`}
        confirmLabel="Allow overpayment"
        loading={pending}
        onConfirm={() => {
          setAllowOverpay(true);
          submit({ allow_overpay: true, confirm_duplicate: confirmDuplicate });
        }}
        onCancel={() => {
          if (!pending) setOverpayOpen(false);
        }}
      />

      <ConfirmModal
        open={duplicateOpen}
        title="Possible duplicate payment"
        description="A payment with the same amount, date, and method already exists. Save another one?"
        confirmLabel="Save anyway"
        loading={pending}
        onConfirm={() => {
          setConfirmDuplicate(true);
          submit({
            allow_overpay: allowOverpay,
            confirm_duplicate: true,
          });
        }}
        onCancel={() => {
          if (!pending) setDuplicateOpen(false);
        }}
      />
    </div>
  );
}
