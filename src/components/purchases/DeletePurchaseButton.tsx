"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ConfirmModal } from "@/components/ui/Modal";
import { deletePurchase } from "@/actions/purchases";

export function DeletePurchaseButton({
  id,
  itemName,
  variant = "link",
}: {
  id: string;
  itemName: string;
  variant?: "link" | "button";
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const onConfirm = () => {
    setError(null);
    startTransition(async () => {
      const result = await deletePurchase(id);
      if (!result.success) {
        setError(result.error ?? "Failed to delete");
        return;
      }
      setOpen(false);
      router.refresh();
      router.push("/purchases");
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          variant === "link"
            ? "text-sm text-danger hover:underline"
            : "rounded-md border border-red-200 bg-danger-soft px-4 py-2.5 text-sm font-medium text-danger hover:bg-red-100"
        }
      >
        Delete
      </button>
      <ConfirmModal
        open={open}
        title="Delete purchase?"
        description={`Delete “${itemName}” and all its payment records? This can’t be undone.`}
        loading={pending}
        onConfirm={onConfirm}
        onCancel={() => {
          if (!pending) {
            setOpen(false);
            setError(null);
          }
        }}
      />
      {error && open && (
        <p className="fixed bottom-4 left-1/2 z-[60] -translate-x-1/2 rounded-md bg-danger px-4 py-2 text-sm text-white">
          {error}
        </p>
      )}
    </>
  );
}
