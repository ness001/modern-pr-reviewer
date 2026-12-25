import type { AdoIteration, ChangeKind, PrContext, PrFileChange } from '../types/pr-chapters';

interface BitbucketDiffStatEntry {
  status?: string;
  new?: { path?: string } | null;
  old?: { path?: string } | null;
}

interface BitbucketServerChangeEntry {
  type?: string;
  path?: { toString?: string };
  srcPath?: { toString?: string };
}

interface BitbucketPagedResponse<T> {
  values?: T[];
  next?: string;
  isLastPage?: boolean;
  nextPageStart?: number;
}

function isBitbucketServer(ctx: PrContext): boolean {
  return ctx.apiBaseUrl.includes('/rest/api/1.0/');
}

function normalizeBitbucketStatus(status: string | undefined): ChangeKind {
  switch ((status ?? '').toLowerCase()) {
    case 'add':
    case 'added':
      return 'add';
    case 'delete':
    case 'removed':
    case 'deleted':
      return 'delete';
    case 'move':
    case 'rename':
    case 'renamed':
      return 'rename';
    default:
      return 'edit';
  }
}

async function bitbucketGetJson<T>(url: string, includeCredentials: boolean): Promise<T> {
  const res = await fetch(url, {
    method: 'GET',
    ...(includeCredentials ? { credentials: 'include' as const } : {}),
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Bitbucket API ${res.status}: ${res.statusText}`);
  }
  return (await res.json()) as T;
}

export async function fetchBitbucketPrIterations(ctx: PrContext): Promise<AdoIteration[]> {
  try {
    if (isBitbucketServer(ctx)) {
      const data = await bitbucketGetJson<
        BitbucketPagedResponse<{ id?: string; authorTimestamp?: number }>
      >(`${ctx.apiBaseUrl}/pull-requests/${ctx.prId}/commits?limit=100`, true);
      const commits = data.values ?? [];
      if (commits.length === 0) return [{ id: 1 }];
      return [...commits].reverse().map((c, idx) => ({
        id: idx + 1,
        createdDate: c.authorTimestamp ? new Date(c.authorTimestamp).toISOString() : undefined,
        sourceRefCommit: c.id ? { commitId: c.id } : undefined,
      }));
    }

    const data = await bitbucketGetJson<
      BitbucketPagedResponse<{ hash?: string; date?: string }>
    >(`${ctx.apiBaseUrl}/pullrequests/${ctx.prId}/commits?pagelen=50`, false);
    const commits = data.values ?? [];
    if (commits.length === 0) return [{ id: 1 }];
    return [...commits].reverse().map((c, idx) => ({
      id: idx + 1,
      createdDate: c.date,
      sourceRefCommit: c.hash ? { commitId: c.hash } : undefined,
    }));
  } catch {
    return [{ id: 1 }];
  }
}

function parseBitbucketDomFiles(): PrFileChange[] {
  const results: PrFileChange[] = [];
  const seen = new Set<string>();
  const links = document.querySelectorAll<HTMLElement>(
    'a[href*="#chg-"], [data-filepath], [data-path]',
  );

  for (const el of links) {
    let raw = el.getAttribute('data-filepath') ?? el.getAttribute('data-path') ?? '';
    if (!raw && el instanceof HTMLAnchorElement) {
      const idx = el.href.indexOf('#chg-');
      if (idx >= 0) {
        try {
          raw = decodeURIComponent(el.href.slice(idx + 5));
        } catch {
          raw = el.href.slice(idx + 5);
        }
      }
    }
    const clean = raw.trim().replace(/^\/+/, '');
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    results.push({ path: `/${clean}`, changeType: 'edit', keyLines: [] });
  }

  return results;
}

export async function fetchBitbucketPrChanges(ctx: PrContext): Promise<PrFileChange[]> {
  try {
    if (isBitbucketServer(ctx)) {
      const entries: BitbucketServerChangeEntry[] = [];
      let start = 0;
      for (let page = 0; page < 3; page += 1) {
        const data = await bitbucketGetJson<BitbucketPagedResponse<BitbucketServerChangeEntry>>(
          `${ctx.apiBaseUrl}/pull-requests/${ctx.prId}/changes?limit=200&start=${start}`,
          true,
        );
        entries.push(...(data.values ?? []));
        if (data.isLastPage || data.nextPageStart == null) break;
        start = data.nextPageStart;
      }

      return entries
        .filter((e) => e.path?.toString)
        .map((e) => {
          const rawPath = e.path!.toString!.replace(/^\/+/, '');
          const src = e.srcPath?.toString?.replace(/^\/+/, '');
          return {
            path: `/${rawPath}`,
            changeType: normalizeBitbucketStatus(e.type),
            originalPath: src ? `/${src}` : undefined,
            keyLines: [],
          };
        });
    }

    const entries: BitbucketDiffStatEntry[] = [];
    let nextUrl: string | undefined =
      `${ctx.apiBaseUrl}/pullrequests/${ctx.prId}/diffstat?pagelen=100`;

    for (let page = 0; page < 3 && nextUrl; page += 1) {
      const data: BitbucketPagedResponse<BitbucketDiffStatEntry> =
        await bitbucketGetJson<BitbucketPagedResponse<BitbucketDiffStatEntry>>(nextUrl, false);
      entries.push(...(data.values ?? []));
      nextUrl = data.next;
    }

    return entries
      .filter((e) => e.new?.path || e.old?.path)
      .map((e) => {
        const rawPath = (e.new?.path || e.old?.path || '').replace(/^\/+/, '');
        return {
          path: `/${rawPath}`,
          changeType: normalizeBitbucketStatus(e.status),
          originalPath: e.old?.path ? `/${e.old.path.replace(/^\/+/, '')}` : undefined,
          keyLines: [],
        };
      });
  } catch (err) {
    const domFiles = parseBitbucketDomFiles();
    if (domFiles.length > 0) return domFiles;
    throw err;
  }
}
