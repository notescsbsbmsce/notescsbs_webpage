import type { QueryClient } from "@tanstack/react-query";

const CACHE_KEY = "notescsbs_public_cache_v1";
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_ENTRIES = 45;
const PUBLIC_ROOT_KEYS = new Set(["semesters", "semester", "subjects", "subject", "notices"]);

interface CachedEntry {
  key: readonly unknown[];
  data: unknown;
  updatedAt: number;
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
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const entries = JSON.parse(raw) as CachedEntry[];
    if (!Array.isArray(entries)) return;

    const now = Date.now();
    for (const entry of entries) {
      if (
        entry &&
        Array.isArray(entry.key) &&
        isPublicCacheableKey(entry.key) &&
        typeof entry.updatedAt === "number" &&
        now - entry.updatedAt < CACHE_TTL_MS &&
        entry.data !== undefined
      ) {
        queryClient.setQueryData(entry.key, entry.data, {
          updatedAt: entry.updatedAt,
        });
      }
    }
  } catch {
    // Ignore corrupt or blocked localStorage
  }
}

/**
 * Persist updated public academic query results to localStorage (debounced).
 */
export function subscribePublicQueryCache(queryClient: QueryClient): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const flush = () => {
    try {
      const now = Date.now();
      const entries: CachedEntry[] = [];
      for (const query of queryClient.getQueryCache().getAll()) {
        if (
          query.state.status === "success" &&
          query.state.data !== undefined &&
          isPublicCacheableKey(query.queryKey) &&
          now - query.state.dataUpdatedAt < CACHE_TTL_MS
        ) {
          entries.push({
            key: query.queryKey,
            data: query.state.data,
            updatedAt: query.state.dataUpdatedAt,
          });
        }
      }

      entries.sort((a, b) => b.updatedAt - a.updatedAt);
      localStorage.setItem(CACHE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
    } catch {
      // Ignore quota exceeded or storage disabled errors
    }
  };

  const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
    if (
      event?.type === "updated" &&
      event.action?.type === "success" &&
      isPublicCacheableKey(event.query.queryKey)
    ) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, 300);
    }
  });

  return () => {
    if (timer) clearTimeout(timer);
    unsubscribe();
  };
}
