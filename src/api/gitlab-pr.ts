import type {
  AdoIteration,
  ChangeKind,
  DiffLimits,
  PrContext,
  PrFileChange,
} from '../types/pr-chapters';
import { extractKeyLinesFromPatch } from './github-pr';

interface GitLabMrVersion {
  id: number;
  created_at?: string;
  head_commit_sha?: string;
  base_commit_sha?: string;
}

interface GitLabDiffEntry {
  old_path?: string;
  new_path?: string;
  new_file?: boolean;
  deleted_file?: boolean;
  renamed_file?: boolean;
  diff?: string;
}

function normalizeGitLabChangeKind(entry: GitLabDiffEntry): ChangeKind {
  if (entry.new_file) return 'add';
  if (entry.deleted_file) return 'delete';
  if (entry.renamed_file) return 'rename';
  return 'edit';
}

async function gitlabGetJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`GitLab API ${res.status}: ${res.statusText}`);
  }
  return (await res.json()) as T;
}

export async function fetchGitLabMrIterations(ctx: PrContext): Promise<AdoIteration[]> {
  try {
    const versions = await gitlabGetJson<GitLabMrVersion[]>(
      `${ctx.apiBaseUrl}/merge_requests/${ctx.prId}/versions`,
    );
    if (!Array.isArray(versions) || versions.length === 0) return [{ id: 1 }];
    // GitLab returns newest first; sort oldest -> newest for consistent iteration IDs.
    return [...versions]
      .reverse()
      .map((v, idx) => ({
        id: idx + 1,
        createdDate: v.created_at,
        sourceRefCommit: v.head_commit_sha ? { commitId: v.head_commit_sha } : undefined,
        targetRefCommit: v.base_commit_sha ? { commitId: v.base_commit_sha } : undefined,
      }));
  } catch {
    return [{ id: 1 }];
  }
}

function parseGitLabDomFiles(): PrFileChange[] {
  const results: PrFileChange[] = [];
  const seen = new Set<string>();
  const nodes = document.querySelectorAll<HTMLElement>(
    '.diff-file[data-path], .file-header-content[data-path], [data-path]',
  );
  for (const el of nodes) {
    const raw = el.getAttribute('data-path') ?? '';
    const clean = raw.trim().replace(/^\/+/, '');
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    results.push({ path: `/${clean}`, changeType: 'edit', keyLines: [] });
  }
  return results;
}

export async function fetchGitLabMrChanges(
  ctx: PrContext,
  limits?: Partial<DiffLimits>,
): Promise<PrFileChange[]> {
  const maxDiffFiles = limits?.maxDiffFiles ?? 0;
  const maxDiffLinesPerFile = limits?.maxDiffLinesPerFile ?? 0;

  try {
    const entries: GitLabDiffEntry[] = [];
    for (let page = 1; page <= 30; page += 1) {
      const batch = await gitlabGetJson<GitLabDiffEntry[]>(
        `${ctx.apiBaseUrl}/merge_requests/${ctx.prId}/diffs?per_page=100&page=${page}`,
      );
      entries.push(...batch);
      if (batch.length < 100) break;
    }

    return entries
      .filter((e) => e.new_path || e.old_path)
      .map((e, idx) => {
        const rawPath = (e.new_path || e.old_path || '').replace(/^\/+/, '');
        return {
          path: `/${rawPath}`,
          changeType: normalizeGitLabChangeKind(e),
          originalPath: e.old_path ? `/${e.old_path.replace(/^\/+/, '')}` : undefined,
          keyLines:
            maxDiffFiles <= 0 || idx < maxDiffFiles
              ? extractKeyLinesFromPatch(e.diff, maxDiffLinesPerFile)
              : [],
        };
      });
  } catch (err) {
    const domFiles = parseGitLabDomFiles();
    if (domFiles.length > 0) return domFiles;
    throw err;
  }
}
