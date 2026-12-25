import type {
  AdoIteration,
  AdoPrContext,
  ChangeKind,
  DiffLimits,
  PrFileChange,
} from '../types/pr-chapters';
import {
  extractKeyChangedLines,
  isBinaryOrLockFile,
} from '../features/pr-chapters/utils/diff-trimmer';

const API_VERSION = '7.1';

interface RawChangeEntry {
  changeType?: string | number;
  originalPath?: string;
  item?: {
    path?: string;
    isFolder?: boolean;
    gitObjectType?: string;
    objectId?: string;
    originalObjectId?: string;
  };
}

export function normalizeChangeType(raw: string | number | undefined): ChangeKind {
  const value = String(raw ?? '').toLowerCase();
  if (value.includes('add') || value === '1') return 'add';
  if (value.includes('delete') || value === '16') return 'delete';
  if (value.includes('rename') || value === '8') return 'rename';
  return 'edit';
}

async function adoGetJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`ADO API ${res.status}: ${res.statusText}`);
  }
  return (await res.json()) as T;
}

async function adoGetBlobText(ctx: AdoPrContext, objectId?: string): Promise<string> {
  if (!objectId || /^0+$/.test(objectId)) return '';
  const url = `${ctx.apiBaseUrl}/blobs/${encodeURIComponent(objectId)}?api-version=${API_VERSION}&$format=text`;
  const res = await fetch(url, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'text/plain' },
  });
  if (!res.ok) return '';
  return await res.text();
}

export async function fetchPrIterations(ctx: AdoPrContext): Promise<AdoIteration[]> {
  const url = `${ctx.apiBaseUrl}/pullRequests/${ctx.prId}/iterations?api-version=${API_VERSION}`;
  const data = await adoGetJson<{ value?: AdoIteration[] }>(url);
  return (data.value ?? []).sort((a, b) => a.id - b.id);
}

const BLOB_FETCH_CONCURRENCY = 6;

async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<void>,
): Promise<void> {
  if (items.length === 0) return;
  let nextIndex = 0;
  const workerCount = Math.min(concurrency, items.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (nextIndex < items.length) {
        const current = nextIndex;
        nextIndex += 1;
        await worker(items[current], current);
      }
    }),
  );
}

export async function fetchIterationChanges(
  ctx: AdoPrContext,
  iterationId: number,
  compareToIterationId?: number | null,
  limits?: Partial<DiffLimits>,
): Promise<PrFileChange[]> {
  const maxDiffFiles = limits?.maxDiffFiles ?? 0;
  const maxDiffLinesPerFile = limits?.maxDiffLinesPerFile ?? 0;

  const params = new URLSearchParams({
    'api-version': API_VERSION,
    '$top': '500',
  });
  if (compareToIterationId && compareToIterationId > 0) {
    params.set('$compareTo', String(compareToIterationId));
  }

  const url = `${ctx.apiBaseUrl}/pullRequests/${ctx.prId}/iterations/${iterationId}/changes?${params.toString()}`;
  const data = await adoGetJson<{ changeEntries?: RawChangeEntry[] }>(url);
  const entries = (data.changeEntries ?? []).filter((entry) => {
    const item = entry.item;
    if (!item?.path || item.isFolder) return false;
    if (item.gitObjectType && item.gitObjectType.toLowerCase() === 'tree') return false;
    return true;
  });

  // Pre-assign which entries fetch blobs in deterministic order before running concurrently.
  let diffFilesPlanned = 0;
  const tasks = entries.map((entry) => {
    const path = entry.item!.path!;
    const changeType = normalizeChangeType(entry.changeType);
    const withinFileCap = maxDiffFiles <= 0 || diffFilesPlanned < maxDiffFiles;
    const shouldFetchDiff = withinFileCap && !isBinaryOrLockFile(path);
    if (shouldFetchDiff) diffFilesPlanned += 1;
    return { entry, path, changeType, shouldFetchDiff };
  });

  // Perf regression note: bounded concurrency (6) replaces serialized per-file await loop
  // (up to 6x lower network wall-time on multi-file ADO PRs).
  const results = new Array<PrFileChange>(tasks.length);
  await runWithConcurrency(tasks, BLOB_FETCH_CONCURRENCY, async (task, idx) => {
    let keyLines: string[] = [];
    if (task.shouldFetchDiff) {
      const [oldText, newText] = await Promise.all([
        task.changeType === 'add'
          ? Promise.resolve('')
          : adoGetBlobText(ctx, task.entry.item?.originalObjectId),
        task.changeType === 'delete'
          ? Promise.resolve('')
          : adoGetBlobText(ctx, task.entry.item?.objectId),
      ]);
      keyLines = extractKeyChangedLines(oldText, newText, maxDiffLinesPerFile);
    }

    results[idx] = {
      path: task.path,
      changeType: task.changeType,
      originalPath: task.entry.originalPath,
      keyLines,
    };
  });

  return results;
}
