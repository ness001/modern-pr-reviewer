import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildFileExplainCacheKey,
  FILE_EXPLAIN_CACHE_PREFIX,
} from '../features/pr-chapters/utils/cache-key';
import { setBoundedStorageItem } from '../features/pr-chapters/utils/storage-cache';
import type { PrChapter, PrContext, PrFileChange, UiLanguage } from '../types/pr-chapters';

export interface FileExplainEntry {
  loading: boolean;
  text?: string;
  error?: string;
  expanded: boolean;
}

export function useFileExplanations(
  ctx: PrContext | null,
  iterationId: number | null,
  language: UiLanguage,
) {
  const [entries, setEntries] = useState<Record<string, FileExplainEntry>>({});
  const entriesRef = useRef<Record<string, FileExplainEntry>>({});
  entriesRef.current = entries;

  const storageKey =
    ctx && iterationId ? buildFileExplainCacheKey(ctx, iterationId, language) : null;

  useEffect(() => {
    if (!storageKey) {
      setEntries({});
      return;
    }
    let cancelled = false;
    chrome.storage.local.get(storageKey).then((data) => {
      if (cancelled) return;
      const saved = data[storageKey] as Record<string, string> | undefined;
      if (!saved || typeof saved !== 'object') {
        setEntries({});
        return;
      }
      const next: Record<string, FileExplainEntry> = {};
      for (const [path, text] of Object.entries(saved)) {
        if (typeof text === 'string' && text.trim()) {
          next[path] = { loading: false, text, expanded: false };
        }
      }
      setEntries(next);
    });
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  const toggleExplainFile = useCallback(
    async (file: PrFileChange, chapter: PrChapter) => {
      if (!ctx) return;

      const current = entriesRef.current[file.path];
      if (current?.loading) return;

      if (current?.text) {
        setEntries((prev) => {
          const item = prev[file.path];
          if (!item) return prev;
          return {
            ...prev,
            [file.path]: { ...item, expanded: !item.expanded },
          };
        });
        return;
      }

      if (current?.error && current.expanded) {
        setEntries((prev) => ({
          ...prev,
          [file.path]: { ...prev[file.path], expanded: false },
        }));
        return;
      }

      setEntries((prev) => ({
        ...prev,
        [file.path]: { loading: true, expanded: true },
      }));

      try {
        const res = (await chrome.runtime.sendMessage({
          type: 'EXPLAIN_FILE',
          payload: {
            path: file.path,
            changeType: file.changeType,
            keyLines: file.keyLines,
            chapterTitle: chapter.title,
            chapterSummary: chapter.summary,
            repo: ctx.repo,
            prId: ctx.prId,
          },
        })) as { ok?: boolean; explanation?: string; error?: string } | undefined;

        if (!res?.ok || !res.explanation) {
          throw new Error(res?.error ?? 'Failed to explain file.');
        }

        const explanation = res.explanation;
        setEntries((prev) => {
          const updated: Record<string, FileExplainEntry> = {
            ...prev,
            [file.path]: { loading: false, text: explanation, expanded: true },
          };
          if (storageKey) {
            const toPersist: Record<string, string> = {};
            for (const [p, entry] of Object.entries(updated)) {
              if (entry.text) toPersist[p] = entry.text;
            }
            void setBoundedStorageItem(storageKey, toPersist, FILE_EXPLAIN_CACHE_PREFIX, 25);
          }
          return updated;
        });
      } catch (err) {
        setEntries((prev) => ({
          ...prev,
          [file.path]: {
            loading: false,
            error: err instanceof Error ? err.message : String(err),
            expanded: true,
          },
        }));
      }
    },
    [ctx, storageKey],
  );

  return { entries, toggleExplainFile };
}
