/**
 * @fileoverview LRU Cache Service with TTL Support
 *
 * Provides a generic, type-safe in-memory cache that minimises redundant
 * Google Gemini API and Maps API calls. The cache uses an LRU (Least
 * Recently Used) eviction policy with per-entry TTL (Time To Live).
 *
 * **Implementation**: Built on top of JavaScript's `Map`, which preserves
 * insertion order. On each `get()`, the accessed entry is deleted and
 * re-inserted to move it to the "most recent" position. Eviction removes
 * from the front (oldest). This gives O(1) get, set, and eviction.
 *
 * **Why not Redis?** For a single-instance deployment (which is the
 * FIFA 2026 stadium use case — one server per stadium), an in-process
 * cache avoids network round-trips and operational complexity. The
 * interface is designed so that swapping to Redis is a drop-in change.
 */
/**
 * Cache hit/miss metrics for monitoring and tuning.
 */
export interface CacheMetrics {
    readonly hits: number;
    readonly misses: number;
    readonly evictions: number;
    readonly size: number;
    /** Hit rate as a percentage (0–100). */
    readonly hitRate: number;
}
/**
 * Generic LRU cache with TTL support and partitioned invalidation.
 *
 * **Partitions**: Entries are tagged with a partition name (e.g.,
 * `"routes"`, `"faq"`, `"crowd-analysis"`) so that the crowd-intelligence
 * service can invalidate its cache without wiping route caches, and
 * vice versa.
 *
 * **Thread safety**: Node.js is single-threaded, so no locks are needed.
 * The `Map` operations are atomic within a single event loop tick.
 *
 * @template T — The type of values stored in this cache instance.
 */
export declare class CacheService<T> {
    private readonly cache;
    private readonly maxEntries;
    private readonly defaultTtlMs;
    private hitCount;
    private missCount;
    private evictionCount;
    /**
     * @param maxEntries     — Maximum number of entries before LRU eviction.
     * @param defaultTtlSecs — Default TTL in seconds for entries without explicit TTL.
     */
    constructor(maxEntries?: number, defaultTtlSecs?: number);
    /**
     * Retrieves a cached value by key, if it exists and hasn't expired.
     *
     * On a hit, the entry is "refreshed" by being moved to the most-recent
     * position in the Map (delete + re-insert), preventing it from being
     * evicted while it's still being accessed.
     *
     * @param key — Cache key.
     * @returns The cached value, or `null` if not found or expired.
     */
    get(key: string): T | null;
    /**
     * Stores a value in the cache with an optional custom TTL.
     *
     * If the cache is at capacity, the least recently used entry
     * (first key in the Map) is evicted before insertion.
     *
     * @param key       — Cache key.
     * @param value     — Value to cache.
     * @param partition — Partition name for selective invalidation.
     * @param ttlSecs   — Custom TTL in seconds (uses default if omitted).
     */
    set(key: string, value: T, partition?: string, ttlSecs?: number): void;
    /**
     * Invalidates all entries in a specific partition.
     *
     * Used when underlying data changes — e.g., when crowd density
     * updates arrive, the `"crowd-analysis"` partition is cleared
     * so the next request gets fresh Gemini analysis.
     *
     * @param partition — The partition name to invalidate.
     * @returns Number of entries removed.
     */
    invalidatePartition(partition: string): number;
    /**
     * Invalidates a single cache entry by key.
     *
     * @param key — The cache key to remove.
     * @returns `true` if the entry existed and was removed.
     */
    invalidate(key: string): boolean;
    /**
     * Clears the entire cache. Used primarily in testing.
     */
    clear(): void;
    /**
     * Returns current cache metrics for monitoring dashboards.
     *
     * The hit rate calculation avoids division by zero when no
     * requests have been made yet.
     */
    getMetrics(): CacheMetrics;
}
//# sourceMappingURL=cache.service.d.ts.map