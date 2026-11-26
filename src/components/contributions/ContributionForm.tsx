"use client";

import { useEffect, useState, useTransition } from "react";
import { useClientNav } from "@/lib/client-nav";
import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { createContribution, updateContribution } from "@/actions/contributions";
import type {
  ContributionStatus,
  ContributionType,
  ContributionWithRelations,
} from "@/lib/types";
import { todayISODate, formatPhone, digitsOnly } from "@/lib/format";
import { useDataStore } from "@/lib/data-store";
import { searchContributorsLocal } from "@/lib/data-selectors";
import { phoneSchema } from "@/lib/validations";
import { Select } from "@/components/ui/Select";

type GoodsRow = {
  key: string;
  item_name: string;
  quantity: string;
};

type SearchHit = {
  id: string;
  name: string;
  phone: string | null;
  contribution_count: number;
};

function emptyItem(): GoodsRow {
  return {
    key: crypto.randomUUID(),
    item_name: "",
    quantity: "",
  };
}

export function ContributionForm({
  mode = "create",
  initial,
}: {
  mode?: "create" | "edit";
  initial?: ContributionWithRelations;
}) {
  const { navigate, back } = useClientNav();
  const { refresh, contributors, contributions } = useDataStore();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [contributorId, setContributorId] = useState(initial?.contributor_id ?? "");
  const [name, setName] = useState(initial?.contributors.name ?? "");
  const [phone, setPhone] = useState(
    digitsOnly(initial?.contributors.phone ?? "").slice(0, 10)
  );
  const [type, setType] = useState<ContributionType>(
    initial?.contribution_type ?? "money"
  );
  const [status, setStatus] = useState<ContributionStatus>(
    initial?.status ?? "paid"
  );
  const [amount, setAmount] = useState(
    initial?.amount != null ? String(initial.amount) : ""
  );
  const [date, setDate] = useState(
    initial?.contribution_date ?? todayISODate()
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [items, setItems] = useState<GoodsRow[]>(
    initial?.contribution_items?.length
      ? initial.contribution_items.map((i) => ({
          key: i.id,
          item_name: i.item_name,
          quantity: i.quantity != null ? String(i.quantity) : "",
        }))
      : [emptyItem()]
  );

  const [hits, setHits] = useState<SearchHit[]>([]);
  const [showHits, setShowHits] = useState(false);

  useEffect(() => {
    if (mode === "edit") return;
    const q = name.trim();
    if (q.length < 2) {
      setHits([]);
      return;
    }
    const results = searchContributorsLocal(contributors, contributions, q);
    setHits(results);
    setShowHits(true);
  }, [name, mode, contributors, contributions]);

  const selectContributor = (hit: SearchHit) => {
    setContributorId(hit.id);
    setName(hit.name);
    setPhone(digitsOnly(hit.phone ?? "").slice(0, 10));
    setShowHits(false);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const phoneCheck = phoneSchema.safeParse(phone);
    if (!phoneCheck.success) {
      setError(phoneCheck.error.issues[0]?.message ?? "Invalid phone number");
      return;
    }

    const payload = {
      contributor_id: contributorId || null,
      contributor_name: name,
      phone: phoneCheck.data,
      contribution_type: type,
      status,
      amount: type === "money" ? Number(amount) : null,
      contribution_date: date,
      notes: notes || null,
      items:
        type === "goods"
          ? items
              .filter((i) => i.item_name.trim())
              .map((i) => ({
                item_name: i.item_name,
                quantity: i.quantity ? Number(i.quantity) : null,
              }))
          : [],
    };

    startTransition(async () => {
      const result =
        mode === "edit" && initial
          ? await updateContribution(initial.id, payload)
          : await createContribution(payload);

      if (!result.success) {
        setError(result.error ?? "Something went wrong");
        return;
      }

      setSuccess(
        mode === "edit" ? "Contribution updated." : "Contribution saved."
      );
      await refresh();
      if (mode === "create") {
        navigate(`/contributions/${result.data?.id}`);
      } else {
        navigate(`/contributions/${initial!.id}`);
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-2xl space-y-6">
      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <div className="relative space-y-4 rounded-lg border border-border bg-white p-5 sm:p-6">
        <div className="relative">
          <Input
            label="Contributor Name"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (contributorId) setContributorId("");
            }}
            onFocus={() => hits.length > 0 && setShowHits(true)}
            placeholder="Start typing a name…"
            autoComplete="off"
            disabled={pending}
          />
          {mode === "create" && showHits && (hits.length > 0 || name.trim().length >= 2) && (
            <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-md border border-border bg-white shadow-lg">
              <p className="border-b border-border bg-surface px-3 py-2 text-xs text-muted">
                Existing contributors — pick one to avoid duplicates
              </p>
              <ul className="max-h-56 overflow-y-auto">
                {hits.map((hit) => (
                  <li key={hit.id}>
                    <button
                      type="button"
                      className="flex w-full flex-col items-start gap-0.5 px-3 py-2.5 text-left text-sm hover:bg-accent-soft"
                      onClick={() => selectContributor(hit)}
                    >
                      <span className="font-medium text-foreground">
                        {hit.name}
                        {hit.phone ? ` · ${formatPhone(hit.phone)}` : ""}
                      </span>
                      <span className="text-xs text-muted">
                        {hit.contribution_count} contribution
                        {hit.contribution_count === 1 ? "" : "s"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {!contributorId && name.trim() && (
                <button
                  type="button"
                  className="w-full border-t border-border px-3 py-2.5 text-left text-sm font-medium text-accent hover:bg-accent-soft"
                  onClick={() => {
                    setContributorId("");
                    setShowHits(false);
                  }}
                >
                  + Add “{name.trim()}” as a new contributor
                </button>
              )}
            </div>
          )}
        </div>

        <Input
          label="Phone Number"
          value={phone}
          onChange={(e) => setPhone(digitsOnly(e.target.value).slice(0, 10))}
          placeholder="Enter phone number"
          inputMode="numeric"
          pattern="(\d{10})?"
          maxLength={10}
          autoComplete="tel"
        />

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-foreground">
            Contribution Type
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["money", "Money"],
                ["goods", "Goods / Items"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setType(value)}
                disabled={pending}
                className={`cursor-pointer rounded-md border px-4 py-2.5 text-sm font-medium transition-[colors,transform] duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] disabled:cursor-not-allowed ${
                  type === value
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border-strong bg-white text-muted hover:bg-surface"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <Select
          label="Status"
          required
          value={status}
          onChange={(e) => setStatus(e.target.value as ContributionStatus)}
          options={[
            { value: "paid", label: "Paid" },
            { value: "pending", label: "Pending" },
          ]}
          disabled={pending}
        />

        {type === "money" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Amount (₹)"
              required
              type="number"
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
            />
            <Input
              label="Contribution Date"
              required
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-foreground">Items</p>
              <p className="text-xs text-muted">
                Add as many items as needed for the same contributor
              </p>
            </div>
            {items.map((item, index) => (
              <div
                key={item.key}
                className="grid gap-3 rounded-md border border-border bg-surface/50 p-3 sm:grid-cols-[1fr_120px_auto]"
              >
                <Input
                  label={index === 0 ? "Item Name" : undefined}
                  required
                  value={item.item_name}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((row) =>
                        row.key === item.key
                          ? { ...row, item_name: e.target.value }
                          : row
                      )
                    )
                  }
                  placeholder="Item name *"
                />
                <Input
                  label={index === 0 ? "Quantity" : undefined}
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.quantity}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((row) =>
                        row.key === item.key
                          ? { ...row, quantity: e.target.value }
                          : row
                      )
                    )
                  }
                  placeholder="Qty"
                />
                <div className={`flex ${index === 0 ? "items-end" : "items-center"}`}>
                  <button
                    type="button"
                    aria-label="Remove item"
                    disabled={items.length === 1}
                    onClick={() =>
                      setItems((prev) => prev.filter((row) => row.key !== item.key))
                    }
                    className="rounded-md border border-border p-2.5 text-muted hover:bg-white hover:text-danger disabled:opacity-40"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setItems((prev) => [...prev, emptyItem()])}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-accent transition-[colors,transform] duration-200 ease-out hover:scale-[1.04] hover:bg-accent-soft active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              Add another item
            </button>
            <Input
              label="Contribution Date"
              required
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        )}

        <Textarea
          label="Notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional notes"
          disabled={pending}
        />
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => back()}
          disabled={pending}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending
            ? "Saving…"
            : mode === "edit"
              ? "Update Contribution"
              : "Save Contribution"}
        </Button>
      </div>
    </form>
  );
}
