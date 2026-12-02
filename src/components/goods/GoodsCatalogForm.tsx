"use client";

import { useMemo, useState, useTransition } from "react";
import { Input } from "@/components/ui/Input";
import { GoodsNameCombobox } from "@/components/goods/GoodsNameCombobox";
import { collectOtherGoodsNames, exactCatalogMatch } from "@/lib/goods-name-suggestions";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { useToast } from "@/components/ui/Toast";
import {
  createGoodsCatalogItem,
  updateGoodsCatalogItem,
} from "@/actions/goods-items";
import { goodsCatalogItemSchema } from "@/lib/validations";
import type { GoodsCatalogItem } from "@/lib/types";
import { useDataStore } from "@/lib/data-store";

const UNIT_SUGGESTIONS = ["kg", "packets", "liters", "pieces", "bags", "boxes"];

export function GoodsCatalogForm({
  mode = "create",
  initial,
  defaultName,
  onDone,
}: {
  mode?: "create" | "edit";
  initial?: GoodsCatalogItem;
  /** Pre-fill name when creating from an existing contribution item */
  defaultName?: string;
  onDone?: () => void;
}) {
  const toast = useToast();
  const { refresh, goodsItems, contributions } = useDataStore();

  const catalogSuggestions = useMemo(
    () =>
      goodsItems
        .filter((g) => mode === "edit" && initial ? g.id !== initial.id : true)
        .map((g) => ({
          id: g.id,
          name: g.name,
          target_quantity: Number(g.target_quantity),
          unit: g.unit,
        })),
    [goodsItems, mode, initial]
  );

  const otherGoodsNames = useMemo(
    () => collectOtherGoodsNames(goodsItems, contributions),
    [goodsItems, contributions]
  );

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(initial?.name ?? defaultName ?? "");
  const [target, setTarget] = useState(
    initial?.target_quantity != null ? String(initial.target_quantity) : ""
  );
  const [unit, setUnit] = useState(initial?.unit ?? "kg");

  const nameAlreadyInCatalog =
    mode === "create" && name.trim()
      ? exactCatalogMatch(name, catalogSuggestions)
      : undefined;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = goodsCatalogItemSchema.safeParse({
      name,
      target_quantity: target === "" ? NaN : Number(target),
      unit,
    });
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? "Check the fields";
      setError(msg);
      toast.error(msg);
      return;
    }

    startTransition(async () => {
      const result =
        mode === "edit" && initial
          ? await updateGoodsCatalogItem(initial.id, parsed.data)
          : await createGoodsCatalogItem(parsed.data);

      if (!result.success) {
        const msg = result.error ?? "Could not save";
        setError(msg);
        toast.error(msg);
        return;
      }

      toast.success(
        mode === "edit" ? "Item updated" : "Item added to goods tracking"
      );
      await refresh();
      if (mode === "create") {
        setName("");
        setTarget("");
        setUnit("kg");
      }
      onDone?.();
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}
      {nameAlreadyInCatalog && (
        <Alert variant="info">
          “{nameAlreadyInCatalog.name}” is already in the catalog. Change the name or
          edit that item on Goods tracking.
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {mode === "edit" ? (
          <Input
            label="Item name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Rice, Appalam, Oil"
            disabled={pending}
          />
        ) : (
          <GoodsNameCombobox
            label="Item name"
            required
            disabled={pending}
            value={name}
            goodsItemId=""
            catalog={catalogSuggestions}
            otherNames={otherGoodsNames}
            placeholder="e.g. Rice, Appalam, Oil"
            onChange={({ goods_item_id, item_name }) => {
              setName(item_name);
              if (goods_item_id) {
                const existing = goodsItems.find((g) => g.id === goods_item_id);
                if (existing) {
                  setTarget(String(existing.target_quantity));
                  setUnit(existing.unit);
                }
              }
            }}
          />
        )}
        <Input
          label="Target quantity"
          required
          type="number"
          min="0.01"
          step="0.01"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          placeholder="e.g. 300"
          disabled={pending}
        />
      </div>
      <div>
        <Input
          label="Unit"
          required
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          placeholder="kg, packets, liters…"
          disabled={pending}
          list="goods-unit-suggestions"
        />
        <datalist id="goods-unit-suggestions">
          {UNIT_SUGGESTIONS.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {mode === "edit" && onDone && (
          <Button type="button" variant="secondary" disabled={pending} onClick={onDone}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={pending || Boolean(nameAlreadyInCatalog)}>
          {pending ? "Saving…" : mode === "edit" ? "Save changes" : "Add item"}
        </Button>
      </div>
    </form>
  );
}