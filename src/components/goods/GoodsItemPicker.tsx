"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { GOODS_SELECT_PLACEHOLDER } from "@/lib/goods-selection";

type PickerOption = { value: string; label: string };

export function GoodsItemPicker({
  label = "Goods item",
  value,
  onChange,
  options,
  placeholder = "Choose a goods item…",
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: PickerOption[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const items = useMemo(
    () => options.filter((o) => o.value !== GOODS_SELECT_PLACEHOLDER && o.value !== ""),
    [options]
  );

  const current = options.find((o) => o.value === value);
  const hasSelection = Boolean(value && value !== GOODS_SELECT_PLACEHOLDER);
  const display = hasSelection && current ? current.label : placeholder;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((o) => o.label.toLowerCase().includes(q));
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative w-full">
      <span id={`${listId}-label`} className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
      </span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={`${listId}-label`}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full max-w-full items-center justify-between gap-3 rounded-md border border-border-strong bg-white px-3 py-2.5 text-left text-sm shadow-sm transition-[border-color,box-shadow] hover:border-accent/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
      >
        <span
          className={`min-w-0 flex-1 truncate ${hasSelection ? "text-foreground" : "text-muted"}`}
        >
          {display}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <div
          className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-md border border-border bg-white shadow-lg"
          style={{ width: "100%" }}
        >
          {items.length > 5 && (
            <div className="border-b border-border bg-surface/50 p-2.5">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search…"
                autoComplete="off"
                className="w-full rounded-md border border-border-strong bg-white px-2.5 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                autoFocus
              />
            </div>
          )}
          <ul
            id={listId}
            role="listbox"
            aria-labelledby={`${listId}-label`}
            className="max-h-60 overflow-y-auto overscroll-contain py-1"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-3 text-center text-sm text-muted">No matching items</li>
            ) : (
              filtered.map((opt) => {
                const selected = opt.value === value;
                return (
                  <li key={opt.value} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent-soft ${
                        selected
                          ? "bg-accent-soft font-medium text-accent"
                          : "text-foreground"
                      }`}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                        setQuery("");
                      }}
                    >
                      <Check
                        className={`h-4 w-4 shrink-0 ${selected ? "opacity-100" : "opacity-0"}`}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1 leading-snug">{opt.label}</span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}