import type { AdoPrContext, CompareMode, UiLanguage } from '../../../types/pr-chapters';

export const CHAPTER_CACHE_PREFIX = 'mpr:chapters:v4:';
export const READ_CACHE_PREFIX = 'mpr:read:v1:';
export const FILE_EXPLAIN_CACHE_PREFIX = 'mpr:file-explain:v3:';
export const CONCEPTS_CACHE_PREFIX = 'mpr:concepts:v1:';

export function buildChapterCacheKey(
  ctx: Pick<AdoPrContext, 'org' | 'project' | 'repo' | 'prId'>,
  iterationId: number,
  mode: CompareMode,
  language: UiLanguage = 'en',
): string {
  return `${CHAPTER_CACHE_PREFIX}${ctx.org}/${ctx.project}/${ctx.repo}#${ctx.prId}@iter${iterationId}:${mode}:${language}`;
}

export function buildReadProgressKey(
  ctx: Pick<AdoPrContext, 'org' | 'project' | 'repo' | 'prId'>,
  iterationId: number,
): string {
  return `${READ_CACHE_PREFIX}${ctx.org}/${ctx.project}/${ctx.repo}#${ctx.prId}@iter${iterationId}`;
}

export function buildFileExplainCacheKey(
  ctx: Pick<AdoPrContext, 'org' | 'project' | 'repo' | 'prId'>,
  iterationId: number,
  language: UiLanguage = 'en',
): string {
  return `${FILE_EXPLAIN_CACHE_PREFIX}${ctx.org}/${ctx.project}/${ctx.repo}#${ctx.prId}@iter${iterationId}:${language}`;
}

export function buildConceptsCacheKey(
  ctx: Pick<AdoPrContext, 'org' | 'project' | 'repo' | 'prId'>,
  iterationId: number,
  language: UiLanguage = 'en',
): string {
  return `${CONCEPTS_CACHE_PREFIX}${ctx.org}/${ctx.project}/${ctx.repo}#${ctx.prId}@iter${iterationId}:${language}`;
}
