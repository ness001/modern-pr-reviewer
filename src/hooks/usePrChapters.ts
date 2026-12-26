import { useCallback, useEffect, useState } from 'react';
import { fetchIterationChanges, fetchPrIterations } from '../api/ado-pr';
import { fetchBitbucketPrChanges, fetchBitbucketPrIterations } from '../api/bitbucket-pr';
import { generatePrChapters } from '../api/chapter-llm';
import { fetchGitHubPrChanges, fetchGitHubPrIterations } from '../api/github-pr';
import { fetchGitLabMrChanges, fetchGitLabMrIterations } from '../api/gitlab-pr';
import {
  buildChapterCacheKey,
  CHAPTER_CACHE_PREFIX,
} from '../features/pr-chapters/utils/cache-key';
import { setBoundedStorageItem } from '../features/pr-chapters/utils/storage-cache';
import { loadSettings } from '../config/settings';
import { useLanguage } from './useLanguage';
import {
  type CachedChapterResult,
  type CompareMode,
  type DiffLimits,
  type PrChapter,
  type PrContext,
  type PrFileChange,
} from '../types/pr-chapters';

async function loadDiffLimits(): Promise<DiffLimits> {
  const settings = await loadSettings();
  return {
    maxDiffFiles: settings.maxDiffFiles,
    maxDiffLinesPerFile: settings.maxDiffLinesPerFile,
  };
}

export interface PrChaptersState {
  loading: boolean;
  error: string | null;
  compareMode: CompareMode;
  setCompareMode: (mode: CompareMode) => void;
  latestIterationId: number | null;
  baseIterationId: number | null;
  canCompareIncremental: boolean;
  chapters: PrChapter[];
  changes: PrFileChange[];
  fromCache: boolean;
  refresh: () => void;
}

export function usePrChapters(ctx: PrContext | null): PrChaptersState {
  const language = useLanguage();
  const [compareMode, setCompareMode] = useState<CompareMode>('full');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestIterationId, setLatestIterationId] = useState<number | null>(null);
  const [baseIterationId, setBaseIterationId] = useState<number | null>(null);
  const [chapters, setChapters] = useState<PrChapter[]>([]);
  const [changes, setChanges] = useState<PrFileChange[]>([]);
  const [fromCache, setFromCache] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const refresh = useCallback(() => setRefreshTick((n) => n + 1), []);

  useEffect(() => {
    if (!ctx) return;
    let cancelled = false;

    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const iterations =
          ctx.provider === 'github'
            ? await fetchGitHubPrIterations(ctx)
            : ctx.provider === 'gitlab'
              ? await fetchGitLabMrIterations(ctx)
              : ctx.provider === 'bitbucket'
                ? await fetchBitbucketPrIterations(ctx)
                : await fetchPrIterations(ctx);
        if (cancelled) return;
        if (iterations.length === 0) {
          setLatestIterationId(null);
          setBaseIterationId(null);
          setChapters([]);
          setChanges([]);
          return;
        }

        const latest = iterations[iterations.length - 1].id;
        const prev =
          ctx.provider === 'ado' && iterations.length > 1
            ? iterations[iterations.length - 2].id
            : null;
        const effectiveMode: CompareMode =
          ctx.provider === 'ado' && compareMode === 'incremental' && prev ? 'incremental' : 'full';
        setLatestIterationId(latest);
        setBaseIterationId(prev);

        const cacheKey = buildChapterCacheKey(ctx, latest, effectiveMode, language);
        if (refreshTick === 0) {
          const stored = await chrome.storage.local.get(cacheKey);
          const cached = stored[cacheKey] as CachedChapterResult | undefined;
          if (!cancelled && cached && cached.iterationId === latest) {
            setChapters(cached.chapters);
            setChanges(cached.changes);
            setFromCache(true);
            return;
          }
        }

        const limits = await loadDiffLimits();
        const fileChanges =
          ctx.provider === 'github'
            ? await fetchGitHubPrChanges(ctx, limits)
            : ctx.provider === 'gitlab'
              ? await fetchGitLabMrChanges(ctx, limits)
              : ctx.provider === 'bitbucket'
                ? await fetchBitbucketPrChanges(ctx)
                : await fetchIterationChanges(
                    ctx,
                    latest,
                    effectiveMode === 'incremental' ? prev : null,
                    limits,
                  );
        if (cancelled) return;

        const generatedChapters = await generatePrChapters(fileChanges);
        if (cancelled) return;

        const record: CachedChapterResult = {
          repo: ctx.repo,
          prId: ctx.prId,
          iterationId: latest,
          compareMode: effectiveMode,
          baseIterationId: effectiveMode === 'incremental' ? prev : null,
          chapters: generatedChapters,
          changes: fileChanges,
          generatedAt: Date.now(),
        };
        await setBoundedStorageItem(cacheKey, record, CHAPTER_CACHE_PREFIX, 20);

        setChapters(record.chapters);
        setChanges(record.changes);
        setFromCache(false);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [ctx, compareMode, refreshTick, language]);

  return {
    loading,
    error,
    compareMode,
    setCompareMode,
    latestIterationId,
    baseIterationId,
    canCompareIncremental: ctx?.provider === 'ado' && baseIterationId !== null,
    chapters,
    changes,
    fromCache,
    refresh,
  };
}
