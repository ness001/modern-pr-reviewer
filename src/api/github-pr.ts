import type {
  AdoIteration,
  ChangeKind,
  DiffLimits,
  PrContext,
  PrFileChange,
} from '../types/pr-chapters';

interface GitHubPrFile {
  filename: string;
  status?: string;
  previous_filename?: string;
  patch?: string;
}

interface GitHubCommit {
  sha: string;
  commit?: { committer?: { date?: string } };
}

function normalizeGitHubStatus(status: string | undefined): ChangeKind {
  switch ((status ?? '').toLowerCase()) {
    case 'added':
      return 'add';
    case 'removed':
      return 'delete';
    case 'renamed':
      return 'rename';
    default:
      return 'edit';
  }
}

export function extractKeyLinesFromPatch(patch: string | undefined, maxLines = 0): string[] {
  if (!patch) return [];
  const lines = patch.split(/\r?\n/);
  const out: string[] = [];
  const unlimited = maxLines <= 0;
  for (const line of lines) {
    if (line.startsWith('@@') || line.startsWith('+++') || line.startsWith('---')) continue;
    if (line.startsWith('+') || line.startsWith('-')) {
      const cleaned = line.slice(1).trim();
      if (!cleaned) continue;
      out.push(`${line[0]} ${cleaned.slice(0, 240)}`);
      if (!unlimited && out.length >= maxLines) break;
    }
  }
  return out;
}

async function githubGetJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status}: ${res.statusText}`);
  }
  return (await res.json()) as T;
}

export async function fetchGitHubPrIterations(ctx: PrContext): Promise<AdoIteration[]> {
  try {
    const commits = await githubGetJson<GitHubCommit[]>(
      `${ctx.apiBaseUrl}/pulls/${ctx.prId}/commits?per_page=100`,
    );
    if (commits.length === 0) return [{ id: 1 }];
    return commits.map((c, idx) => ({
      id: idx + 1,
      createdDate: c.commit?.committer?.date,
      sourceRefCommit: { commitId: c.sha },
    }));
  } catch {
    // Fallback to a single logical iteration if commits endpoint is rate-limited
    return [{ id: 1 }];
  }
}

function parseGitHubDomFiles(): PrFileChange[] {
  const results: PrFileChange[] = [];
  const seen = new Set<string>();

  // Works on both classic /files and new /changes GitHub PR views
  const candidates = document.querySelectorAll<HTMLElement>(
    '[data-path], [data-file-path], a[href*="#diff-"], button[data-path]',
  );

  for (const el of candidates) {
    const raw =
      el.getAttribute('data-path') ??
      el.getAttribute('data-file-path') ??
      el.getAttribute('title') ??
      '';
    const path = raw.trim().replace(/^\/+/, '');
    if (!path || !path.includes('.') || seen.has(path)) continue;
    seen.add(path);
    results.push({
      path: `/${path}`,
      changeType: 'edit',
      keyLines: [],
    });
  }

  return results;
}

export async function fetchGitHubPrChanges(
  ctx: PrContext,
  limits?: Partial<DiffLimits>,
): Promise<PrFileChange[]> {
  const maxDiffFiles = limits?.maxDiffFiles ?? 0;
  const maxDiffLinesPerFile = limits?.maxDiffLinesPerFile ?? 0;

  try {
    const allFiles: GitHubPrFile[] = [];
    for (let page = 1; page <= 30; page += 1) {
      const batch = await githubGetJson<GitHubPrFile[]>(
        `${ctx.apiBaseUrl}/pulls/${ctx.prId}/files?per_page=100&page=${page}`,
      );
      allFiles.push(...batch);
      if (batch.length < 100) break;
    }

    return allFiles.map((f, idx) => ({
      path: f.filename.startsWith('/') ? f.filename : `/${f.filename}`,
      changeType: normalizeGitHubStatus(f.status),
      originalPath: f.previous_filename ? `/${f.previous_filename.replace(/^\/+/, '')}` : undefined,
      keyLines:
        maxDiffFiles <= 0 || idx < maxDiffFiles
          ? extractKeyLinesFromPatch(f.patch, maxDiffLinesPerFile)
          : [],
    }));
  } catch (err) {
    const domFiles = parseGitHubDomFiles();
    if (domFiles.length > 0) return domFiles;
    throw err;
  }
}
