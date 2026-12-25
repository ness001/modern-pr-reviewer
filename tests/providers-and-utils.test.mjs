import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './helpers/load-ts.mjs';

test('llm-response-parser handles plain JSON, fenced JSON, and rejects malformed responses', async () => {
  const { parseChaptersResponse, parseConceptsResponse } = await loadTs(
    'src/api/llm-response-parser.ts',
  );

  const fenced = '```json\n{"chapters":[{"title":"Auth","summary":"Updates token flow.","files":["/a.ts"]}]}\n```';
  const chapters = parseChaptersResponse(fenced);
  assert.equal(chapters.length, 1);
  assert.equal(chapters[0].title, 'Auth');

  assert.throws(
    () => parseChaptersResponse('{"notChapters":[]}'),
    /did not contain a chapters array/,
  );
  assert.throws(() => parseChaptersResponse('not valid json'));

  const concepts = parseConceptsResponse(
    '```json\n{"concepts":[{"term":"ShadowRoot","category":"DOM","summary":"Isolates styles."}]}\n```',
    'fallback text',
  );
  assert.equal(concepts.length, 1);
  assert.equal(concepts[0].term, 'ShadowRoot');

  const fallbackConcepts = parseConceptsResponse(
    '{"concepts":[]}',
    'ServiceWorker handles OIDC token refresh and RBAC checks.',
  );
  assert.ok(fallbackConcepts.some((c) => c.term === 'ServiceWorker'));
});

test('extractKeyChangedLines diffs added/removed lines, respects 70/30 cap, and truncates long lines', async () => {
  const { extractKeyChangedLines, isBinaryOrLockFile } = await loadTs(
    'src/features/pr-chapters/utils/diff-trimmer.ts',
  );

  assert.equal(isBinaryOrLockFile('/assets/logo.PNG'), true);
  assert.equal(isBinaryOrLockFile('/pnpm-lock.yaml'), true);
  assert.equal(isBinaryOrLockFile('/src/index.ts'), false);

  const longLine = `const payload = "${'x'.repeat(300)}";`;
  const oldText = ['const shared = 1;', 'const removed1 = 1;', 'const removed2 = 2;'].join('\n');
  const newText = ['  const shared = 1;  ', 'const added1 = 1;', longLine].join('\n');

  const all = extractKeyChangedLines(oldText, newText, 0);
  assert.equal(all.length, 4);
  assert.ok(all.includes('+ const added1 = 1;'));
  assert.ok(all.includes('- const removed1 = 1;'));
  assert.ok(all.includes('- const removed2 = 2;'));
  const truncated = all.find((l) => l.startsWith('+ const payload'));
  assert.ok(truncated && truncated.endsWith('…') && truncated.length <= 243);

  const capped = extractKeyChangedLines(
    Array.from({ length: 15 }, (_, i) => `const old${i} = ${i};`).join('\n'),
    Array.from({ length: 15 }, (_, i) => `const new${i} = ${i};`).join('\n'),
    10,
  );
  assert.equal(capped.length, 10);
  assert.equal(capped.filter((l) => l.startsWith('+ ')).length, 7);
  assert.equal(capped.filter((l) => l.startsWith('- ')).length, 3);
});

test('cache-key builders distinguish language and scope all 4 cache namespaces', async () => {
  const {
    buildChapterCacheKey,
    buildReadProgressKey,
    buildFileExplainCacheKey,
    buildConceptsCacheKey,
    CHAPTER_CACHE_PREFIX,
    FILE_EXPLAIN_CACHE_PREFIX,
    CONCEPTS_CACHE_PREFIX,
  } = await loadTs('src/features/pr-chapters/utils/cache-key.ts');

  const ctx = { org: 'o', project: 'p', repo: 'r', prId: 7 };
  assert.notEqual(
    buildChapterCacheKey(ctx, 3, 'full', 'en'),
    buildChapterCacheKey(ctx, 3, 'full', 'zh'),
  );
  assert.ok(buildChapterCacheKey(ctx, 3, 'full', 'zh').startsWith(CHAPTER_CACHE_PREFIX));
  assert.ok(buildFileExplainCacheKey(ctx, 3, 'en').startsWith(FILE_EXPLAIN_CACHE_PREFIX));
  assert.notEqual(
    buildFileExplainCacheKey(ctx, 3, 'en'),
    buildFileExplainCacheKey(ctx, 3, 'zh'),
  );
  assert.ok(buildConceptsCacheKey(ctx, 3, 'en').startsWith(CONCEPTS_CACHE_PREFIX));
  assert.notEqual(buildConceptsCacheKey(ctx, 3, 'en'), buildConceptsCacheKey(ctx, 3, 'zh'));
  assert.ok(buildReadProgressKey(ctx, 3).includes('o/p/r#7@iter3'));
});

test('selectKeysToEvict removes oldest keys while preserving incoming key', async () => {
  const { selectKeysToEvict } = await loadTs(
    'src/features/pr-chapters/utils/storage-cache.ts',
  );

  const entries = [
    { key: 'k1', timestamp: 100 },
    { key: 'k2', timestamp: 200 },
    { key: 'k3', timestamp: 300 },
    { key: 'k4', timestamp: 400 },
  ];

  assert.deepEqual(selectKeysToEvict(entries, 3, 'k4'), ['k1']);
  assert.deepEqual(selectKeysToEvict(entries, 2, 'k1'), ['k2', 'k3']);
  assert.deepEqual(selectKeysToEvict(entries, 5, 'k4'), []);
});

test('GitHub, GitLab, and Bitbucket file URL builders produce valid anchored links', async () => {
  const { buildGitHubFileUrl } = await loadTs(
    'src/features/pr-chapters/utils/github-navigator.ts',
  );
  const { buildGitLabFileUrl } = await loadTs(
    'src/features/pr-chapters/utils/gitlab-navigator.ts',
  );
  const { buildBitbucketFileUrl } = await loadTs(
    'src/features/pr-chapters/utils/bitbucket-navigator.ts',
  );

  const prevWindow = globalThis.window;
  globalThis.window = { location: { pathname: '/acme/app/pull/5/changes' } };
  try {
    const ghUrl = await buildGitHubFileUrl(
      { prBaseUrl: 'https://github.com/acme/app/pull/5' },
      '/src/index.ts',
    );
    assert.match(ghUrl, /^https:\/\/github\.com\/acme\/app\/pull\/5\/changes#diff-[0-9a-f]{64}$/);
  } finally {
    globalThis.window = prevWindow;
  }

  assert.equal(
    buildGitLabFileUrl(
      { prBaseUrl: 'https://gitlab.com/g/r/-/merge_requests/9' },
      '/src/a b.ts',
    ),
    'https://gitlab.com/g/r/-/merge_requests/9/diffs?file=src%2Fa%20b.ts',
  );

  assert.equal(
    buildBitbucketFileUrl(
      { prBaseUrl: 'https://bitbucket.org/w/r/pull-requests/12' },
      '/src/main.go',
    ),
    'https://bitbucket.org/w/r/pull-requests/12#chg-src%2Fmain.go',
  );
});

test('fetchIterationChanges filters folders/lockfiles, respects maxDiffFiles, and fetches blobs concurrently', async () => {
  const { fetchIterationChanges, normalizeChangeType } = await loadTs('src/api/ado-pr.ts');

  assert.equal(normalizeChangeType('1'), 'add');
  assert.equal(normalizeChangeType(16), 'delete');
  assert.equal(normalizeChangeType('rename'), 'rename');
  assert.equal(normalizeChangeType('edit'), 'edit');

  const originalFetch = globalThis.fetch;
  let inFlight = 0;
  let maxInFlight = 0;
  globalThis.fetch = async (url) => {
    const s = String(url);
    if (s.includes('/changes?')) {
      return {
        ok: true,
        json: async () => ({
          changeEntries: [
            { changeType: 'edit', item: { path: '/src', isFolder: true } },
            { changeType: 'edit', item: { path: '/pnpm-lock.yaml', objectId: 'lock1', originalObjectId: 'lock0' } },
            { changeType: 'add', item: { path: '/src/a.ts', objectId: 'a1' } },
            { changeType: 'edit', item: { path: '/src/b.ts', objectId: 'b1', originalObjectId: 'b0' } },
            { changeType: 'add', item: { path: '/src/c.ts', objectId: 'c1' } },
          ],
        }),
      };
    }
    inFlight += 1;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise((r) => setTimeout(r, 15));
    inFlight -= 1;
    return {
      ok: true,
      text: async () => (s.includes('b0') ? 'const x = 1;' : 'const x = 2;'),
    };
  };

  try {
    const ctx = {
      provider: 'ado',
      origin: 'https://dev.azure.com',
      org: 'o',
      project: 'p',
      repo: 'r',
      prId: 1,
      apiBaseUrl: 'https://dev.azure.com/o/p/_apis/git/repositories/r',
      prBaseUrl: 'https://dev.azure.com/o/p/_git/r/pullrequest/1',
    };
    const changes = await fetchIterationChanges(ctx, 2, null, { maxDiffFiles: 2 });
    assert.deepEqual(
      changes.map((c) => c.path),
      ['/pnpm-lock.yaml', '/src/a.ts', '/src/b.ts', '/src/c.ts'],
    );
    assert.equal(changes[0].keyLines.length, 0); // lockfile skipped
    assert.ok(changes[1].keyLines.length > 0); // /src/a.ts fetched (#1)
    assert.ok(changes[2].keyLines.length > 0); // /src/b.ts fetched (#2)
    assert.equal(changes[3].keyLines.length, 0); // /src/c.ts capped by maxDiffFiles=2
    assert.ok(maxInFlight >= 2, `expected concurrent blob fetches, got maxInFlight=${maxInFlight}`);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('fetchGitHubPrChanges paginates and respects maxDiffFiles cap', async () => {
  const { fetchGitHubPrChanges } = await loadTs('src/api/github-pr.ts');
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (url) => {
    calls += 1;
    const isPage1 = new URL(String(url)).searchParams.get('page') === '1';
    const items = isPage1
      ? Array.from({ length: 100 }, (_, i) => ({
          filename: `src/f${i}.ts`,
          status: 'modified',
          patch: '@@ -1 +1 @@\n-old\n+new',
        }))
      : [{ filename: 'src/last.ts', status: 'added', patch: '@@ -0,0 +1 @@\n+export const z = 1;' }];
    return { ok: true, json: async () => items };
  };

  try {
    const res = await fetchGitHubPrChanges(
      { apiBaseUrl: 'https://api.github.com/repos/o/r', prId: 10 },
      { maxDiffFiles: 2, maxDiffLinesPerFile: 1 },
    );
    assert.equal(calls, 2);
    assert.equal(res.length, 101);
    assert.equal(res[0].keyLines.length, 1);
    assert.equal(res[1].keyLines.length, 1);
    assert.equal(res[2].keyLines.length, 0);
    assert.equal(res[100].changeType, 'add');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
