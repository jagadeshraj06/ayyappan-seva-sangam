"use client";

import {
  LayoutDashboard,
  PlusCircle,
  List,
  Users,
  FileDown,
  ShoppingBag,
  Package,
  Lock,
} from "lucide-react";
import Image from "next/image";
import { lockApp } from "@/actions/auth";
import { BRAND_LOGO, BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";
import { AppLink, usePathname } from "@/lib/client-nav";

const nav = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/contributions/new", label: "Add Contribution", icon: PlusCircle },
  { href: "/contributions", label: "Contributions", icon: List },
  { href: "/contributors", label: "Contributors", icon: Users },
  { href: "/goods-tracking", label: "Goods tracking", icon: Package },
  { href: "/purchases", label: "Purchases & Payments", icon: ShoppingBag },
  { href: "/reports", label: "Reports / Export", icon: FileDown },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/contributions/new") return pathname === "/contributions/new";
  if (href === "/contributions") {
    return (
      pathname === "/contributions" ||
      (pathname.startsWith("/contributions/") &&
        pathname !== "/contributions/new")
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <aside className="flex h-full flex-col border-r border-border bg-white">
      <div className="border-b border-border px-5 py-5">
        <AppLink
          href="/"
          onClick={onNavigate}
          className="flex flex-col items-center gap-3 text-center"
        >
          <Image
            src={BRAND_LOGO}
            alt={BRAND_NAME}
            width={112}
            height={112}
            className="h-24 w-24 rounded-full object-cover shadow-sm ring-1 ring-border"
            priority
          />
          <div>
            <p className="font-[family-name:var(--font-display)] text-sm font-semibold leading-snug tracking-tight text-foreground">
              {BRAND_NAME}
            </p>
            <p className="mt-1.5 text-xs text-muted">{BRAND_TAGLINE}</p>
          </div>
        </AppLink>
      </div>

      <nav className="flex-1 space-y-0.5 px-3 py-4">
        {nav.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <AppLink
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-[colors,transform] duration-200 ease-out hover:scale-[1.02] active:scale-[0.99] ${
                active
                  ? "bg-accent-soft font-medium text-accent"
                  : "text-muted hover:bg-surface hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              {item.label}
            </AppLink>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <form action={lockApp}>
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm text-muted transition-[colors,transform] duration-200 ease-out hover:scale-[1.02] hover:bg-surface hover:text-foreground active:scale-[0.99]"
          >
            <Lock className="h-4 w-4" strokeWidth={1.75} />
            Private access · Lock
          </button>
        </form>
      </div>
    </aside>
  );
}
