/**
 * @fileoverview Unit Tests for Cache Service
 *
 * Tests LRU eviction, TTL expiry, partition invalidation,
 * and cache metrics tracking.
 */

import { CacheService } from '../../src/services/cache.service';

describe('CacheService', () => {
  let cache: CacheService<string>;

  beforeEach(() => {
    cache = new CacheService<string>(5, 60); // max 5 entries, 60s TTL
  });

  /* ---- Basic Get/Set ---- */

  describe('get and set', () => {
    it('should store and retrieve a value', () => {
      cache.set('key1', 'value1');
      expect(cache.get('key1')).toBe('value1');
    });

    it('should return null for non-existent keys', () => {
      expect(cache.get('nonexistent')).toBeNull();
    });

    it('should overwrite existing values', () => {
      cache.set('key1', 'original');
      cache.set('key1', 'updated');
      expect(cache.get('key1')).toBe('updated');
    });
  });

  /* ---- TTL Expiry ---- */

  describe('TTL expiry', () => {
    it('should expire entries after TTL', () => {
      /* Use a very short TTL */
      const shortCache = new CacheService<string>(10, 0); // 0 seconds TTL
      shortCache.set('expiring', 'value', 'test', 0);

      /* The entry should be expired immediately (or nearly) */
      /* We need to wait at least 1ms for Date.now() to advance */
      const result = shortCache.get('expiring');
      /* Since TTL is 0 seconds (0ms), it expires at set time */
      expect(result).toBeNull();
    });

    it('should not expire entries within TTL', () => {
      cache.set('valid', 'value', 'test', 3600); // 1 hour TTL
      expect(cache.get('valid')).toBe('value');
    });
  });

  /* ---- LRU Eviction ---- */

  describe('LRU eviction', () => {
    it('should evict the least recently used entry when at capacity', () => {
      /* Fill cache to capacity (5 entries) */
      cache.set('a', '1');
      cache.set('b', '2');
      cache.set('c', '3');
      cache.set('d', '4');
      cache.set('e', '5');

      /* Adding a 6th entry should evict 'a' (oldest) */
      cache.set('f', '6');

      expect(cache.get('a')).toBeNull(); // evicted
      expect(cache.get('f')).toBe('6'); // newest
      expect(cache.get('b')).toBe('2'); // still present
    });

    it('should refresh LRU position on get()', () => {
      cache.set('a', '1');
      cache.set('b', '2');
      cache.set('c', '3');
      cache.set('d', '4');
      cache.set('e', '5');

      /* Access 'a' to move it to most-recent position */
      cache.get('a');

      /* Adding a 6th entry should now evict 'b' (oldest after 'a' was refreshed) */
      cache.set('f', '6');

      expect(cache.get('a')).toBe('1'); // refreshed, still present
      expect(cache.get('b')).toBeNull(); // evicted
    });
  });

  /* ---- Partition Invalidation ---- */

  describe('invalidatePartition', () => {
    it('should remove all entries in a partition', () => {
      cache.set('route1', 'data1', 'routes');
      cache.set('route2', 'data2', 'routes');
      cache.set('faq1', 'data3', 'faq');

      const removed = cache.invalidatePartition('routes');

      expect(removed).toBe(2);
      expect(cache.get('route1')).toBeNull();
      expect(cache.get('route2')).toBeNull();
      expect(cache.get('faq1')).toBe('data3'); // unaffected
    });

    it('should return 0 when partition is empty', () => {
      const removed = cache.invalidatePartition('nonexistent');
      expect(removed).toBe(0);
    });
  });

  /* ---- Single Key Invalidation ---- */

  describe('invalidate', () => {
    it('should remove a specific entry', () => {
      cache.set('key1', 'value1');
      const removed = cache.invalidate('key1');

      expect(removed).toBe(true);
      expect(cache.get('key1')).toBeNull();
    });

    it('should return false for non-existent key', () => {
      expect(cache.invalidate('nonexistent')).toBe(false);
    });
  });

  /* ---- Clear ---- */

  describe('clear', () => {
    it('should remove all entries and reset metrics', () => {
      cache.set('a', '1');
      cache.set('b', '2');
      cache.get('a');
      cache.get('nonexistent');

      cache.clear();

      expect(cache.get('a')).toBeNull();
      expect(cache.get('b')).toBeNull();

      const metrics = cache.getMetrics();
      expect(metrics.size).toBe(0);
      expect(metrics.hits).toBe(0);
      expect(metrics.misses).toBe(2);
    });
  });

  /* ---- Metrics ---- */

  describe('getMetrics', () => {
    it('should track hits and misses accurately', () => {
      cache.set('key1', 'value1');

      cache.get('key1');       // hit
      cache.get('key1');       // hit
      cache.get('nonexistent'); // miss

      const metrics = cache.getMetrics();

      expect(metrics.hits).toBe(2);
      expect(metrics.misses).toBe(1);
      expect(metrics.hitRate).toBe(67); // 2/3 ≈ 67%
      expect(metrics.size).toBe(1);
    });

    it('should return 0 hit rate when no requests made', () => {
      const metrics = cache.getMetrics();
      expect(metrics.hitRate).toBe(0);
    });

    it('should track evictions', () => {
      cache.set('a', '1');
      cache.set('b', '2');
      cache.set('c', '3');
      cache.set('d', '4');
      cache.set('e', '5');
      cache.set('f', '6'); // triggers eviction of 'a'

      const metrics = cache.getMetrics();
      expect(metrics.evictions).toBe(1);
    });
  });
});
