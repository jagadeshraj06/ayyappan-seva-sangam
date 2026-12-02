"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/ui/Input";
import {
  exactCatalogMatch,
  filterGoodsSuggestions,
  type GoodsCatalogSuggestion,
} from "@/lib/goods-name-suggestions";

export function GoodsNameCombobox({
  label,
  required,
  disabled,
  value,
  goodsItemId,
  catalog,
  otherNames,
  onChange,
  placeholder = "Start typing item name…",
  minChars = 1,
}: {
  label?: string;
  required?: boolean;
  disabled?: boolean;
  value: string;
  goodsItemId: string;
  catalog: GoodsCatalogSuggestion[];
  otherNames: string[];
  onChange: (next: { goods_item_id: string; item_name: string }) => void;
  placeholder?: string;
  minChars?: number;
}) {
  const [open, setOpen] = useState(false);

  const { catalogHits, otherHits } = useMemo(
    () => filterGoodsSuggestions(value, catalog, otherNames),
    [value, catalog, otherNames]
  );

  const exactMatch = useMemo(
    () => (value.trim() ? exactCatalogMatch(value, catalog) : undefined),
    [value, catalog]
  );

  const showPanel =
    open &&
    value.trim().length >= minChars &&
    (catalogHits.length > 0 ||
      otherHits.length > 0 ||
      (value.trim().length >= minChars && !exactMatch));

  const pickCatalog = (item: GoodsCatalogSuggestion) => {
    onChange({ goods_item_id: item.id, item_name: item.name });
    setOpen(false);
  };

  const pickOtherName = (name: string) => {
    onChange({ goods_item_id: "", item_name: name });
    setOpen(false);
  };

  const useAsNew = () => {
    onChange({ goods_item_id: "", item_name: value.trim() });
    setOpen(false);
  };

  return (
    <div className="relative">
      <Input
        label={label}
        required={required}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => {
          const next = e.target.value;
          const match = exactCatalogMatch(next, catalog);
          onChange({
            goods_item_id: match?.id ?? "",
            item_name: next,
          });
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          window.setTimeout(() => setOpen(false), 150);
        }}
      />
      {goodsItemId && catalog.some((g) => g.id === goodsItemId) && (
        <p className="mt-1 text-xs text-muted">Linked to tracked item with target</p>
      )}

      {showPanel && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-md border border-border bg-white shadow-lg">
          <p className="border-b border-border bg-surface px-3 py-2 text-xs text-muted">
            Existing items — pick one or add as new
          </p>
          <ul className="max-h-56 overflow-y-auto">
            {catalogHits.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="flex w-full flex-col items-start gap-0.5 px-3 py-2.5 text-left text-sm hover:bg-accent-soft"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pickCatalog(item)}
                >
                  <span className="font-medium text-foreground">{item.name}</span>
                  <span className="text-xs text-muted">
                    Target: {item.target_quantity} {item.unit}
                  </span>
                </button>
              </li>
            ))}
            {otherHits.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  className="flex w-full flex-col items-start px-3 py-2.5 text-left text-sm hover:bg-accent-soft"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pickOtherName(name)}
                >
                  <span className="font-medium text-foreground">{name}</span>
                  <span className="text-xs text-muted">From past contributions</span>
                </button>
              </li>
            ))}
          </ul>
          {value.trim() && !exactMatch && (
            <button
              type="button"
              className="w-full border-t border-border px-3 py-2.5 text-left text-sm font-medium text-accent hover:bg-accent-soft"
              onMouseDown={(e) => e.preventDefault()}
              onClick={useAsNew}
            >
              + Add “{value.trim()}” as new item
            </button>
          )}
        </div>
      )}
    </div>
  );
}