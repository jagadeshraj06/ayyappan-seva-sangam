"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useClientNav } from "@/lib/client-nav";

export type ActionItem = {
  label: string;
  href?: string;
  onClick?: () => void;
  tone?: "default" | "accent" | "danger";
  disabled?: boolean;
};

export function ActionsMenu({
  label = "Actions",
  items,
}: {
  label?: string;
  title?: string;
  items: ActionItem[];
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null
  );
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const { navigate } = useClientNav();

  const updatePosition = () => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 168;
    const left = Math.min(
      Math.max(8, rect.right - menuWidth),
      window.innerWidth - menuWidth - 8
    );
    setCoords({ top: rect.bottom + 4, left });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const onPointer = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        buttonRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onReposition = () => updatePosition();

    document.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border-strong bg-white px-3 py-1.5 text-sm font-medium text-foreground transition-[colors,transform] duration-200 hover:scale-[1.03] hover:bg-surface active:scale-[0.98]"
      >
        {label}
        <ChevronDown
          className={`h-3.5 w-3.5 text-muted transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && coords && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          style={{ top: coords.top, left: coords.left }}
          className="fixed z-50 min-w-[10.5rem] overflow-hidden rounded-md border border-border bg-white py-1 shadow-lg"
        >
          {items.map((item) => {
            const tone =
              item.tone === "danger"
                ? "text-danger"
                : item.tone === "accent"
                  ? "text-accent"
                  : "text-foreground";
            return (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                className={`flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50 ${tone}`}
                onClick={() => {
                  if (item.disabled) return;
                  setOpen(false);
                  if (item.href) {
                    navigate(item.href);
                    return;
                  }
                  item.onClick?.();
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
