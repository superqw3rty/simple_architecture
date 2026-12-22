import { getCacheEntry, setCacheEntry } from '#server/entities/cache/index.ts';

export interface GetOrLoadOptions<T> {
  // Unique across sources: prefix it with the source name, e.g. "tvmaze:/shows/1".
  key: string;
  ttlMs: number;
  load: () => Promise<T>;
  // Passed in by tests to move time; defaults to the clock.
  now?: number;
}

// Loads in flight, so that parallel calls for one key share a single load.
const pendingLoads = new Map<string, Promise<unknown>>();

// A failed load is not stored: the error goes to every waiting caller and the next call tries again.
export async function getOrLoad<T>({
  key,
  ttlMs,
  load,
  now = Date.now(),
}: GetOrLoadOptions<T>): Promise<T> {
  const entry = getCacheEntry(key);
  if (entry && entry.expiresAt > now) {
    return entry.data as T;
  }

  const pending = pendingLoads.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const loadAndStore = async (): Promise<T> => {
    const data = await load();
    setCacheEntry(key, { data, expiresAt: now + ttlMs });
    return data;
  };
  const loading = loadAndStore().finally(() => pendingLoads.delete(key));
  pendingLoads.set(key, loading);
  return loading;
}
