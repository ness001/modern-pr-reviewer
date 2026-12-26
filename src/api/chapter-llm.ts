import type { PrChapter, PrFileChange } from '../types/pr-chapters';

interface GenerateChaptersResponse {
  ok: boolean;
  chapters?: Array<{
    title?: string;
    summary?: string;
    files?: string[];
    keyFiles?: string[];
  }>;
  error?: string;
}

const LOW_SIGNAL_FILE_RE = /(\.csproj|\.fsproj|\.vbproj|\.json|\.yaml|\.yml|\.md|\.lock|test\.|tests\/|\.spec\.)/i;

function pickLocalKeyFiles(files: PrFileChange[]): string[] {
  const ranked = [...files].sort((a, b) => {
    const aLow = LOW_SIGNAL_FILE_RE.test(a.path) ? 1 : 0;
    const bLow = LOW_SIGNAL_FILE_RE.test(b.path) ? 1 : 0;
    if (aLow !== bLow) return aLow - bLow;
    return b.keyLines.length - a.keyLines.length;
  });
  return ranked
    .filter((f) => !LOW_SIGNAL_FILE_RE.test(f.path))
    .slice(0, 2)
    .map((f) => f.path);
}

export function buildLocalChapters(changes: PrFileChange[]): PrChapter[] {
  const buckets = new Map<string, PrFileChange[]>();

  for (const file of changes) {
    const parts = file.path.replace(/^\/+/, '').split('/');
    const groupKey = parts.length > 1 ? parts.slice(0, Math.min(2, parts.length - 1)).join('/') : 'Root files';
    const list = buckets.get(groupKey) ?? [];
    list.push(file);
    buckets.set(groupKey, list);
  }

  let index = 0;
  return Array.from(buckets.entries()).map(([group, files]) => {
    index += 1;
    const kinds = Array.from(new Set(files.map((f) => f.changeType))).join('/');
    return {
      id: `ch-${index}`,
      title: group === 'Root files' ? 'Root configuration & files' : `${group}`,
      summary: `Covers ${files.length} file(s) (${kinds}) under ${group}.`,
      files: files.map((f) => f.path),
      keyFiles: pickLocalKeyFiles(files),
    };
  });
}

export function normalizeAndValidateChapters(
  rawChapters: Array<{
    title?: string;
    summary?: string;
    files?: string[];
    keyFiles?: string[];
  }>,
  changes: PrFileChange[],
): PrChapter[] {
  const validPaths = new Set(changes.map((c) => c.path));
  const covered = new Set<string>();
  const chapters: PrChapter[] = [];

  for (const item of rawChapters) {
    const title = (item.title ?? '').trim();
    const summary = (item.summary ?? '').trim();
    const files = Array.from(
      new Set((item.files ?? []).filter((f) => typeof f === 'string' && validPaths.has(f))),
    );
    if (!title || files.length === 0) continue;

    const fileSet = new Set(files);
    const keyFiles = Array.from(
      new Set((item.keyFiles ?? []).filter((f) => typeof f === 'string' && fileSet.has(f))),
    ).slice(0, 2);

    files.forEach((f) => covered.add(f));
    chapters.push({
      id: `ch-${chapters.length + 1}`,
      title,
      summary: summary || `Groups ${files.length} changed file(s).`,
      files,
      ...(keyFiles.length > 0 ? { keyFiles } : {}),
    });
  }

  const missing = changes.map((c) => c.path).filter((p) => !covered.has(p));
  if (missing.length > 0) {
    chapters.push({
      id: `ch-${chapters.length + 1}`,
      title: 'Other changes',
      summary: `Includes ${missing.length} remaining changed file(s) not assigned above.`,
      files: missing,
    });
  }

  return chapters.length > 0 ? chapters : buildLocalChapters(changes);
}

export async function generatePrChapters(
  changes: PrFileChange[],
): Promise<PrChapter[]> {
  if (changes.length === 0) {
    return [];
  }

  const response = (await chrome.runtime.sendMessage({
    type: 'GENERATE_CHAPTERS',
    payload: { changes },
  })) as GenerateChaptersResponse | undefined;

  if (!response?.ok || !response.chapters) {
    throw new Error(response?.error ?? 'Failed to generate PR chapters.');
  }

  return normalizeAndValidateChapters(response.chapters, changes);
}
