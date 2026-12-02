"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  ContributionWithRelations,
  Contributor,
  GoodsCatalogItem,
  PurchaseWithPayments,
} from "@/lib/types";

export type BootstrapPayload = {
  contributions: ContributionWithRelations[];
  contributors: Contributor[];
  purchases: PurchaseWithPayments[];
  goodsItems: GoodsCatalogItem[];
  /** False until migration 004 is applied on the database */
  goodsTrackingReady?: boolean;
  fetchedAt: string;
};

type DataStoreValue = {
  contributions: ContributionWithRelations[];
  contributors: Contributor[];
  purchases: PurchaseWithPayments[];
  goodsItems: GoodsCatalogItem[];
  goodsTrackingReady: boolean;
  loaded: boolean;
  loading: boolean;
  error: string | null;
  fetchedAt: string | null;
  refresh: () => Promise<void>;
  getContribution: (id: string) => ContributionWithRelations | undefined;
  getPurchase: (id: string) => PurchaseWithPayments | undefined;
};

const DataStoreContext = createContext<DataStoreValue | null>(null);

async function fetchBootstrap(): Promise<BootstrapPayload> {
  const res = await fetch("/api/bootstrap", { cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || "Failed to load app data");
  }
  return body as BootstrapPayload;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [contributions, setContributions] = useState<
    ContributionWithRelations[]
  >([]);
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [purchases, setPurchases] = useState<PurchaseWithPayments[]>([]);
  const [goodsItems, setGoodsItems] = useState<GoodsCatalogItem[]>([]);
  const [goodsTrackingReady, setGoodsTrackingReady] = useState(true);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadedRef = useRef(false);

  const applyPayload = useCallback((payload: BootstrapPayload) => {
    setContributions(payload.contributions ?? []);
    setContributors(payload.contributors ?? []);
    setPurchases(payload.purchases ?? []);
    setGoodsItems(payload.goodsItems ?? []);
    setGoodsTrackingReady(payload.goodsTrackingReady !== false);
    setFetchedAt(payload.fetchedAt);
    setLoaded(true);
    loadedRef.current = true;
    setError(null);
  }, []);

  const snapshotRef = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    // After first load, keep current UI while silently refreshing
    const silent = loadedRef.current;
    if (!silent) setLoading(true);
    try {
      const payload = await fetchBootstrap();
      const nextSnapshot = JSON.stringify({
        contributions: payload.contributions,
        contributors: payload.contributors,
        purchases: payload.purchases,
        goodsItems: payload.goodsItems,
        goodsTrackingReady: payload.goodsTrackingReady,
      });
      // Skip React state updates when nothing changed
      if (snapshotRef.current === nextSnapshot) {
        setError(null);
        return;
      }
      snapshotRef.current = nextSnapshot;
      applyPayload(payload);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load app data");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [applyPayload]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<DataStoreValue>(
    () => ({
      contributions,
      contributors,
      purchases,
      goodsItems,
      goodsTrackingReady,
      loaded,
      loading,
      error,
      fetchedAt,
      refresh,
      getContribution: (id) => contributions.find((c) => c.id === id),
      getPurchase: (id) => purchases.find((p) => p.id === id),
    }),
    [
      contributions,
      contributors,
      purchases,
      goodsItems,
      goodsTrackingReady,
      loaded,
      loading,
      error,
      fetchedAt,
      refresh,
    ]
  );

  return (
    <DataStoreContext.Provider value={value}>
      {children}
    </DataStoreContext.Provider>
  );
}

export function useDataStore() {
  const ctx = useContext(DataStoreContext);
  if (!ctx) {
    throw new Error("useDataStore must be used within DataProvider");
  }
  return ctx;
}
