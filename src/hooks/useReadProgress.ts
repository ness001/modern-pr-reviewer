import { useCallback, useEffect, useState } from 'react';
import { buildReadProgressKey } from '../features/pr-chapters/utils/cache-key';
import type { AdoPrContext } from '../types/pr-chapters';

export function useReadProgress(ctx: AdoPrContext | null, iterationId: number | null) {
  const [readSet, setReadSet] = useState<Set<string>>(() => new Set());

  const storageKey = ctx && iterationId ? buildReadProgressKey(ctx, iterationId) : null;

  useEffect(() => {
    if (!storageKey) {
      setReadSet(new Set());
      return;
    }
    let cancelled = false;
    chrome.storage.local.get(storageKey).then((data) => {
      if (cancelled) return;
      const saved = data[storageKey];
      setReadSet(new Set(Array.isArray(saved) ? (saved as string[]) : []));
    });
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  const toggleRead = useCallback(
    (filePath: string) => {
      if (!storageKey) return;
      setReadSet((prev) => {
        const next = new Set(prev);
        if (next.has(filePath)) {
          next.delete(filePath);
        } else {
          next.add(filePath);
        }
        void chrome.storage.local.set({ [storageKey]: Array.from(next) });
        return next;
      });
    },
    [storageKey],
  );

  return { readSet, toggleRead };
}
