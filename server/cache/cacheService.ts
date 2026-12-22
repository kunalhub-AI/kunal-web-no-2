/**
 * High-Performance Caching Service (LRU TTL + Redis-Compatible Interface)
 * Speeds up 200,000+ listing marketplace pagination, facets, autocomplete suggestions,
 * and Admin KPI analytics with instant prefix invalidation on mutations.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class AureliaCacheService {
  private store = new Map<string, CacheEntry<unknown>>();
  private readonly maxEntries = 500;
  private hits = 0;
  private misses = 0;

  public get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses++;
      return null;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses++;
      return null;
    }
    // Refresh LRU order
    this.store.delete(key);
    this.store.set(key, entry);
    this.hits++;
    return entry.value as T;
  }

  public set<T>(key: string, value: T, ttlMs = 30_000) {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  public invalidatePrefix(prefix: string) {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  public clearAll() {
    this.store.clear();
  }

  public stats() {
    return {
      entries: this.store.size,
      hits: this.hits,
      misses: this.misses,
      hitRatePct: this.hits + this.misses > 0 ? Math.round((this.hits / (this.hits + this.misses)) * 100) : 0,
    };
  }
}

export const cacheService = new AureliaCacheService();
