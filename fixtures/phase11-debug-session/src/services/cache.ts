// Caching layer with a RACE CONDITION
// BUG: When data.ts takes >100ms to respond, the cache returns stale data
// from a previous request while simultaneously updating in the background.
// The stale data may have fewer items, which combined with the off-by-one
// in transform.ts causes the paginated result to return empty.

import { DataItem } from "../utils/transform";
import { fetchAllItems } from "./data";

interface CacheEntry {
  data: DataItem[];
  timestamp: number;
  loading: boolean;
  pendingPromise?: Promise<DataItem[]>;
}

const CACHE_TTL_MS = 100; // Very short TTL to make the race condition observable

let cache: CacheEntry = {
  data: [],
  timestamp: 0,
  loading: false,
  pendingPromise: undefined,
};

/**
 * Get items from cache, refreshing if stale.
 * FIX: When a refresh is already in progress, wait for it to complete
 * instead of returning stale data.
 */
export async function getCachedItems(): Promise<DataItem[]> {
  const now = Date.now();
  const isStale = now - cache.timestamp > CACHE_TTL_MS;

  if (!isStale && cache.data.length > 0) {
    return cache.data;
  }

  // FIX: If already loading, wait for the in-flight request instead of returning stale data
  if (cache.loading && cache.pendingPromise) {
    return cache.pendingPromise;
  }

  // Start background refresh
  cache.loading = true;

  // Create the promise and store it so concurrent requests can wait for it
  cache.pendingPromise = (async () => {
    try {
      const freshData = await fetchAllItems();
      cache.data = freshData;
      cache.timestamp = Date.now();
      return freshData;
    } catch (err) {
      // On error, return whatever we have
      return cache.data;
    } finally {
      cache.loading = false;
      cache.pendingPromise = undefined;
    }
  })();

  return cache.pendingPromise;
}

/**
 * Invalidate the cache, forcing next request to fetch fresh data.
 */
export function invalidateCache(): void {
  cache.data = [];
  cache.timestamp = 0;
  cache.loading = false;
  cache.pendingPromise = undefined;
}

/**
 * Get cache stats for debugging.
 */
export function getCacheStats(): {
  itemCount: number;
  ageMs: number;
  isLoading: boolean;
  isStale: boolean;
} {
  const now = Date.now();
  return {
    itemCount: cache.data.length,
    ageMs: now - cache.timestamp,
    isLoading: cache.loading,
    isStale: now - cache.timestamp > CACHE_TTL_MS,
  };
}

// Reset cache for testing
export function resetCache(): void {
  cache = {
    data: [],
    timestamp: 0,
    loading: false,
    pendingPromise: undefined,
  };
}
