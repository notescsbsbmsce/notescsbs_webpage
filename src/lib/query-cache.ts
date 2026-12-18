import type { QueryClient } from "@tanstack/react-query";

const LEGACY_CACHE_KEY = "notescsbs_public_cache_v2";
const CACHE_KEY = "notescsbs_public_cache_v3";
const CACHE_VERSION = 3;
// Keep cached snapshots up to 24h for instant 0ms stale-while-revalidate hydration;
// React Query's 10m staleTime still triggers silent background revalidation when > 10m old.
const MAX_PERSIST_AGE_MS = 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 50;
const MAX_STORAGE_BYTES = 1_500_000; // ~1.5 MB soft cap to avoid QuotaExceededError
const PUBLIC_ROOT_KEYS = new Set(["semesters", "semester", "subjects", "subject", "notices"]);

interface CachedEntry {
  key: readonly unknown[];
  data: unknown;
  updatedAt: number;
}

interface PersistedEnvelope {
  version: number;
  entries: CachedEntry[];
}

function isPublicCacheableKey(queryKey: readonly unknown[]): boolean {
  const root = queryKey[0];
  return typeof root === "string" && PUBLIC_ROOT_KEYS.has(root);
}

/**
 * Hydrate public read-only academic queries from localStorage on startup for instant 0ms renders.
 */
export function hydratePublicQueryCache(queryClient: QueryClient): void {
  try {
    localStorage.removeItem("notescsbs_public_cache_v1");
    localStorage.removeItem(LEGACY_CACHE_KEY);
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;

    const parsed = JSON.parse(raw) as PersistedEnvelope;
    if (!parsed || parsed.version !== CACHE_VERSION || !Array.isArray(parsed.entries)) {
      localStorage.removeItem(CACHE_KEY);
      return;
    }

    const now = Date.now();
    for (const entry of parsed.entries) {
      if (
        entry &&
        Array.isArray(entry.key) &&
        isPublicCacheableKey(entry.key) &&
        typeof entry.updatedAt === "number" &&
        now - entry.updatedAt < MAX_PERSIST_AGE_MS &&
        entry.data !== undefined
      ) {
        queryClient.setQueryData(entry.key, entry.data, {
          updatedAt: entry.updatedAt,
        });
      }
    }
  } catch {
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch {
      // Ignore blocked storage
    }
  }
}

/**
 * Serialize and persist public query cache with size-budget eviction.
 */
function persistEntries(entries: CachedEntry[]): void {
  entries.sort((a, b) => b.updatedAt - a.updatedAt);
  let trimmed = entries.slice(0, MAX_ENTRIES);

  while (trimmed.length > 0) {
    const payload = JSON.stringify({
      version: CACHE_VERSION,
      entries: trimmed,
    } satisfies PersistedEnvelope);

    if (payload.length <= MAX_STORAGE_BYTES) {
      try {
        localStorage.setItem(CACHE_KEY, payload);
        return;
      } catch {
        // QuotaExceededError: evict oldest 25% and retry
        trimmed = trimmed.slice(0, Math.floor(trimmed.length * 0.75));
        continue;
      }
    }

    trimmed = trimmed.slice(0, Math.floor(trimmed.length * 0.75));
  }
}

/**
 * Clear persisted public cache (and optionally invalidate live React Query entries).
 */
export function clearPublicQueryCache(queryClient?: QueryClient): void {
  try {
    localStorage.removeItem(CACHE_KEY);
    localStorage.removeItem(LEGACY_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }

  if (queryClient) {
    for (const root of PUBLIC_ROOT_KEYS) {
      void queryClient.invalidateQueries({ queryKey: [root] });
    }
  }
}

/**
 * Persist updated public academic query results to localStorage (debounced + pagehide flush).
 */
export function subscribePublicQueryCache(queryClient: QueryClient): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let dirty = false;

  const flush = () => {
    if (!dirty) return;
    dirty = false;
    try {
      const now = Date.now();
      const entries: CachedEntry[] = [];
      for (const query of queryClient.getQueryCache().getAll()) {
        if (
          query.state.status === "success" &&
          query.state.data !== undefined &&
          isPublicCacheableKey(query.queryKey) &&
          now - query.state.dataUpdatedAt < MAX_PERSIST_AGE_MS
        ) {
          entries.push({
            key: query.queryKey,
            data: query.state.data,
            updatedAt: query.state.dataUpdatedAt,
          });
        }
      }

      persistEntries(entries);
    } catch {
      // Ignore storage errors
    }
  };

  const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
    if (
      event?.type === "updated" &&
      event.action?.type === "success" &&
      isPublicCacheableKey(event.query.queryKey)
    ) {
      dirty = true;
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, 350);
    }
  });

  const handleVisibilityOrHide = () => {
    if (typeof document === "undefined" || document.visibilityState === "hidden") {
      flush();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", handleVisibilityOrHide);
  }

  return () => {
    if (timer) clearTimeout(timer);
    flush();
    unsubscribe();
    if (typeof window !== "undefined") {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", handleVisibilityOrHide);
    }
  };
}
