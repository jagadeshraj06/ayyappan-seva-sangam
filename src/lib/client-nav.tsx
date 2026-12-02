"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from "react";

type ClientNavValue = {
  pathname: string;
  search: string;
  searchParams: URLSearchParams;
  href: string;
  navigate: (href: string, opts?: { replace?: boolean }) => void;
  back: () => void;
};

const ClientNavContext = createContext<ClientNavValue | null>(null);

function readLocation() {
  if (typeof window === "undefined") {
    return { pathname: "/", search: "" };
  }
  return {
    pathname: window.location.pathname,
    search: window.location.search,
  };
}

const SERVER_SNAPSHOT = { pathname: "/", search: "" } as const;
let locSnapshot: { pathname: string; search: string } = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

function emit() {
  const next = readLocation();
  // Keep referential equality when URL did not change
  if (
    next.pathname === locSnapshot.pathname &&
    next.search === locSnapshot.search
  ) {
    return;
  }
  locSnapshot = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return locSnapshot;
}

function getServerSnapshot() {
  return SERVER_SNAPSHOT;
}

function applyUrl(href: string, replace: boolean) {
  const url = new URL(href, window.location.origin);
  if (replace) {
    window.history.replaceState(window.history.state, "", url.pathname + url.search);
  } else {
    window.history.pushState(window.history.state, "", url.pathname + url.search);
  }
  emit();
}

export function ClientNavProvider({ children }: { children: ReactNode }) {
  // Keep snapshot in sync for first client paint
  useEffect(() => {
    locSnapshot = readLocation();
    emit();
    const onPop = () => emit();
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const loc = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const navigate = useCallback((href: string, opts?: { replace?: boolean }) => {
    applyUrl(href, opts?.replace ?? false);
    window.scrollTo(0, 0);
  }, []);

  const back = useCallback(() => {
    window.history.back();
  }, []);

  const value = useMemo<ClientNavValue>(() => {
    const searchParams = new URLSearchParams(
      loc.search.startsWith("?") ? loc.search.slice(1) : loc.search
    );
    return {
      pathname: loc.pathname,
      search: loc.search,
      searchParams,
      href: loc.pathname + loc.search,
      navigate,
      back,
    };
  }, [loc.pathname, loc.search, navigate, back]);

  return (
    <ClientNavContext.Provider value={value}>{children}</ClientNavContext.Provider>
  );
}

export function useClientNav() {
  const ctx = useContext(ClientNavContext);
  if (!ctx) {
    throw new Error("useClientNav must be used within ClientNavProvider");
  }
  return ctx;
}

export function usePathname() {
  return useClientNav().pathname;
}

export function useSearchParams() {
  return useClientNav().searchParams;
}

export function useParams<T extends Record<string, string> = Record<string, string>>() {
  const { pathname } = useClientNav();
  return matchParams(pathname) as T;
}

export function AppLink({
  href,
  children,
  className,
  onClick,
  prefetch: _prefetch,
  replace,
  ...rest
}: {
  href: string;
  children: ReactNode;
  className?: string;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
  prefetch?: boolean;
  replace?: boolean;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick">) {
  const { navigate, href: current } = useClientNav();

  return (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        onClick?.(e);
        if (
          e.defaultPrevented ||
          e.button !== 0 ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey
        ) {
          return;
        }
        e.preventDefault();
        if (href !== current) {
          navigate(href, { replace });
        }
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

/** Match dynamic segments from known app routes. */
export function matchParams(pathname: string): Record<string, string> {
  const patterns: Array<{ re: RegExp; keys: string[] }> = [
    { re: /^\/contributions\/([^/]+)\/edit\/?$/, keys: ["id"] },
    { re: /^\/contributions\/([^/]+)\/?$/, keys: ["id"] },
    { re: /^\/contributors\/([^/]+)\/?$/, keys: ["id"] },
    { re: /^\/purchases\/([^/]+)\/edit\/?$/, keys: ["id"] },
    { re: /^\/purchases\/([^/]+)\/?$/, keys: ["id"] },
  ];
  for (const { re, keys } of patterns) {
    const m = pathname.match(re);
    if (m) {
      const out: Record<string, string> = {};
      keys.forEach((k, i) => {
        out[k] = decodeURIComponent(m[i + 1]);
      });
      return out;
    }
  }
  return {};
}

export function matchRoute(pathname: string): string {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/") return "dashboard";
  if (path === "/contributions/new") return "contribution-new";
  if (/^\/contributions\/[^/]+\/edit$/.test(path)) return "contribution-edit";
  if (/^\/contributions\/[^/]+$/.test(path)) return "contribution-detail";
  if (path === "/contributions") return "contributions";
  if (/^\/contributors\/[^/]+$/.test(path)) return "contributor-detail";
  if (path === "/contributors") return "contributors";
  if (path === "/purchases/new") return "purchase-new";
  if (/^\/purchases\/[^/]+\/edit$/.test(path)) return "purchase-edit";
  if (/^\/purchases\/[^/]+$/.test(path)) return "purchase-detail";
  if (path === "/purchases") return "purchases";
  if (path === "/reports") return "reports";
  if (path === "/goods-tracking") return "goods-tracking";
  return "not-found";
}
