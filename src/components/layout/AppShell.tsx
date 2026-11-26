"use client";

import { Suspense, useState } from "react";
import { Menu, X } from "lucide-react";
import { BRAND_NAME } from "@/lib/brand";
import { DataProvider, useDataStore } from "@/lib/data-store";
import { Sidebar } from "./Sidebar";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";

function AppContent({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { loaded, error, refresh } = useDataStore();

  return (
    <div className="min-h-screen bg-surface">
      <div className="fixed inset-y-0 left-0 z-30 hidden w-[var(--sidebar-width)] lg:block">
        <Sidebar />
      </div>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/30"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[min(100%,var(--sidebar-width))] bg-white shadow-xl">
            <Sidebar onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <div className="lg:pl-[var(--sidebar-width)]">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-md border border-border p-2 text-foreground"
            aria-label="Open menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="min-w-0">
            <p className="font-[family-name:var(--font-display)] text-xs font-semibold leading-snug sm:text-sm">
              {BRAND_NAME}
            </p>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {!loaded ? (
            error ? (
              <div className="space-y-4">
                <Alert variant="error">{error}</Alert>
                <Button onClick={() => void refresh()}>Retry</Button>
              </div>
            ) : (
              <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
                <p className="font-[family-name:var(--font-display)] text-lg font-semibold">
                  Loading records…
                </p>
                <p className="text-sm text-muted">
                  Fetching all data once so tab switches stay fast
                </p>
              </div>
            )
          ) : (
            <Suspense
              fallback={
                <p className="text-sm text-muted">Opening page…</p>
              }
            >
              {children}
            </Suspense>
          )}
        </main>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <DataProvider>
      <AppContent>{children}</AppContent>
    </DataProvider>
  );
}
