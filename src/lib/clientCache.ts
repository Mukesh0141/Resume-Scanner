// Client-side memory + localStorage cache so state persists across routes and serverless cold starts
const cache = new Map<string, { data: unknown; ts: number }>();

export function getCached<T>(key: string, maxAgeMs = 86_400_000): T | null {
  const entry = cache.get(key);
  if (entry && Date.now() - entry.ts <= maxAgeMs) {
    return entry.data as T;
  }
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(`cp_cache:${key}`);
      if (raw) {
        const parsed = JSON.parse(raw) as { data: T; ts: number };
        if (Date.now() - parsed.ts <= maxAgeMs) {
          cache.set(key, parsed);
          return parsed.data;
        }
      }
    } catch {
      // ignore storage errors
    }
  }
  return null;
}

export function setCached(key: string, data: unknown) {
  const entry = { data, ts: Date.now() };
  cache.set(key, entry);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(`cp_cache:${key}`, JSON.stringify(entry));
    } catch {
      // ignore quota errors
    }
  }
}

export function invalidateCache(prefix?: string) {
  if (!prefix) {
    cache.clear();
    if (typeof window !== "undefined") {
      try {
        for (const k of Object.keys(window.localStorage)) {
          if (k.startsWith("cp_cache:")) window.localStorage.removeItem(k);
        }
      } catch {}
    }
    return;
  }
  for (const k of cache.keys()) {
    if (k.startsWith(prefix)) cache.delete(k);
  }
  if (typeof window !== "undefined") {
    try {
      for (const k of Object.keys(window.localStorage)) {
        if (k.startsWith(`cp_cache:${prefix}`)) window.localStorage.removeItem(k);
      }
    } catch {}
  }
}
