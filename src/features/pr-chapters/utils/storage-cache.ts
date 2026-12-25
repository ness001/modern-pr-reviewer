export interface StorageKeyTimestamp {
  key: string;
  timestamp: number;
}

/**
 * Returns the oldest keys that should be removed so at most `maxEntries` remain.
 * Keeps `incomingKey` out of eviction even if already present.
 */
export function selectKeysToEvict(
  entries: StorageKeyTimestamp[],
  maxEntries: number,
  incomingKey?: string,
): string[] {
  if (maxEntries <= 0) return [];
  const candidates = entries.filter((e) => e.key !== incomingKey);
  const allowedExisting = incomingKey ? Math.max(0, maxEntries - 1) : maxEntries;
  if (candidates.length <= allowedExisting) return [];

  const sortedOldestFirst = [...candidates].sort(
    (a, b) => a.timestamp - b.timestamp || a.key.localeCompare(b.key),
  );
  const removeCount = candidates.length - allowedExisting;
  return sortedOldestFirst.slice(0, removeCount).map((e) => e.key);
}

function readTimestamp(value: unknown): number {
  if (value && typeof value === 'object' && 'generatedAt' in value) {
    const ts = Number((value as { generatedAt?: unknown }).generatedAt);
    if (Number.isFinite(ts)) return ts;
  }
  return 0;
}

/**
 * Writes a cache entry into `chrome.storage.local` and evicts oldest entries
 * sharing `prefix` once the bucket exceeds `maxEntries`.
 * Regression note: prevents unbounded `chrome.storage.local` growth toward the 10 MB MV3 quota.
 */
export async function setBoundedStorageItem(
  key: string,
  value: unknown,
  prefix: string,
  maxEntries = 25,
): Promise<void> {
  await chrome.storage.local.set({ [key]: value });
  try {
    const all = await chrome.storage.local.get(null);
    const matching: StorageKeyTimestamp[] = [];
    for (const [k, v] of Object.entries(all)) {
      if (k.startsWith(prefix)) {
        matching.push({ key: k, timestamp: readTimestamp(v) });
      }
    }
    const toRemove = selectKeysToEvict(matching, maxEntries, key);
    if (toRemove.length > 0) {
      await chrome.storage.local.remove(toRemove);
    }
  } catch {
    // Best-effort pruning; primary write already succeeded.
  }
}
