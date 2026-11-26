"use client";

import { useState, useTransition } from "react";
import { useClientNav } from "@/lib/client-nav";
import { ConfirmModal } from "@/components/ui/Modal";
import { deleteContribution } from "@/actions/contributions";
import { useDataStore } from "@/lib/data-store";

export function DeleteContributionButton({
  id,
  contributorName,
  variant = "link",
  hideTrigger = false,
  open: controlledOpen,
  onOpenChange,
}: {
  id: string;
  contributorName: string;
  variant?: "link" | "button";
  hideTrigger?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { navigate } = useClientNav();
  const { refresh } = useDataStore();

  const onConfirm = () => {
    setError(null);
    startTransition(async () => {
      const result = await deleteContribution(id);
      if (!result.success) {
        setError(result.error ?? "Failed to delete");
        return;
      }
      setOpen(false);
      await refresh();
      navigate("/contributions");
    });
  };

  return (
    <>
      {!hideTrigger && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={
            variant === "link"
              ? "cursor-pointer text-sm text-danger transition-transform duration-200 hover:scale-[1.04] hover:underline active:scale-[0.98]"
              : "cursor-pointer rounded-md border border-red-200 bg-danger-soft px-4 py-2.5 text-sm font-medium text-danger transition-[colors,transform,box-shadow] duration-200 ease-out hover:scale-[1.04] hover:bg-red-100 hover:shadow-sm active:scale-[0.98]"
          }
        >
          Delete
        </button>
      )}
      <ConfirmModal
        open={open}
        title="Delete contribution?"
        description={`Delete this contribution from ${contributorName}? This can’t be undone.`}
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
