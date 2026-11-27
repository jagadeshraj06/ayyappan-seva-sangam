"use client";

import { useState, useTransition } from "react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { updateContributor } from "@/actions/contributors";
import { useDataStore } from "@/lib/data-store";

export function EditContributorForm({
  id,
  name: initialName,
  phone: initialPhone,
}: {
  id: string;
  name: string;
  phone: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { refresh } = useDataStore();

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Edit contributor
      </Button>
    );
  }

  return (
    <form
      className="w-full max-w-md space-y-3 rounded-lg border border-border bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);
        startTransition(async () => {
          const result = await updateContributor(id, {
            name,
            phone: initialPhone,
          });
          if (!result.success) {
            setError(result.error ?? "Update failed");
            return;
          }
          setSuccess("Contributor updated");
          setOpen(false);
          await refresh();
        });
      }}
    >
      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}
      <Input
        label="Name"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setOpen(false)}
          disabled={pending}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
