import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './helpers/load-ts.mjs';

test('parseAdoPrUrl parses dev.azure.com and visualstudio.com PR URLs', async () => {
  const { parseAdoPrUrl } = await loadTs('src/hooks/useAdoPrContext.ts');

  const dev = parseAdoPrUrl('https://dev.azure.com/myorg/myproj/_git/myrepo/pullrequest/42?_a=files');
  assert.equal(dev?.org, 'myorg');
  assert.equal(dev?.project, 'myproj');
  assert.equal(dev?.repo, 'myrepo');
  assert.equal(dev?.prId, 42);
  assert.equal(dev?.apiBaseUrl, 'https://dev.azure.com/myorg/myproj/_apis/git/repositories/myrepo');

  const vs = parseAdoPrUrl('https://contoso.visualstudio.com/Core/_git/Service/pullrequest/99');
  assert.equal(vs?.org, 'contoso');
  assert.equal(vs?.project, 'Core');
  assert.equal(vs?.repo, 'Service');
  assert.equal(vs?.prId, 99);

  const dc = parseAdoPrUrl(
    'https://o365exchange.visualstudio.com/DefaultCollection/O365%20Core/_git/ControlPlane/pullrequest/6052942',
  );
  assert.equal(dc?.org, 'o365exchange');
  assert.equal(dc?.project, 'O365 Core');
  assert.equal(dc?.repo, 'ControlPlane');
  assert.equal(dc?.prId, 6052942);
  assert.equal(
    dc?.apiBaseUrl,
    'https://o365exchange.visualstudio.com/DefaultCollection/O365%20Core/_apis/git/repositories/ControlPlane',
  );

  assert.equal(parseAdoPrUrl('https://dev.azure.com/myorg/myproj/_git/myrepo/pullrequests'), null);
});

test('parseGitHubPrUrl and parsePrUrl parse GitHub PR URLs including /changes', async () => {
  const { parseGitHubPrUrl, parsePrUrl } = await loadTs('src/hooks/useAdoPrContext.ts');

  const pr = parseGitHubPrUrl('https://github.com/stablyai/orca/pull/82225/changes');
  assert.equal(pr?.provider, 'github');
  assert.equal(pr?.org, 'stablyai');
  assert.equal(pr?.repo, 'orca');
  assert.equal(pr?.prId, 82225);
  assert.equal(pr?.apiBaseUrl, 'https://api.github.com/repos/stablyai/orca');
  assert.equal(pr?.prBaseUrl, 'https://github.com/stablyai/orca/pull/82225');

  const viaUnified = parsePrUrl('https://github.com/stablyai/orca/pull/82225/files');
  assert.equal(viaUnified?.provider, 'github');
  assert.equal(viaUnified?.prId, 82225);

  assert.equal(parseGitHubPrUrl('https://github.com/stablyai/orca/pulls'), null);
});

test('parseGitLabMrUrl and parseBitbucketPrUrl parse GitLab MRs and Bitbucket PRs', async () => {
  const { parseGitLabMrUrl, parseBitbucketPrUrl, parsePrUrl } = await loadTs(
    'src/hooks/useAdoPrContext.ts',
  );

  const gl = parseGitLabMrUrl('https://gitlab.com/group/sub/my-repo/-/merge_requests/314/diffs');
  assert.equal(gl?.provider, 'gitlab');
  assert.equal(gl?.org, 'group');
  assert.equal(gl?.project, 'group/sub/my-repo');
  assert.equal(gl?.repo, 'my-repo');
  assert.equal(gl?.prId, 314);
  assert.equal(
    gl?.apiBaseUrl,
    'https://gitlab.com/api/v4/projects/group%2Fsub%2Fmy-repo',
  );
  assert.equal(gl?.prBaseUrl, 'https://gitlab.com/group/sub/my-repo/-/merge_requests/314');

  const glUnified = parsePrUrl('https://gitlab.example.com/team/app/-/merge_requests/9');
  assert.equal(glUnified?.provider, 'gitlab');
  assert.equal(glUnified?.prId, 9);

  const glCustom = parsePrUrl('https://git.corp.internal/platform/api/-/merge_requests/42/diffs');
  assert.equal(glCustom?.provider, 'gitlab');
  assert.equal(glCustom?.apiBaseUrl, 'https://git.corp.internal/api/v4/projects/platform%2Fapi');
  assert.equal(glCustom?.prId, 42);

  const bb = parseBitbucketPrUrl('https://bitbucket.org/acme/backend/pull-requests/77/diff');
  assert.equal(bb?.provider, 'bitbucket');
  assert.equal(bb?.org, 'acme');
  assert.equal(bb?.repo, 'backend');
  assert.equal(bb?.prId, 77);
  assert.equal(bb?.apiBaseUrl, 'https://api.bitbucket.org/2.0/repositories/acme/backend');
  assert.equal(bb?.prBaseUrl, 'https://bitbucket.org/acme/backend/pull-requests/77');

  const bbServer = parsePrUrl('https://stash.corp.internal/projects/CORE/repos/gateway/pull-requests/18/diff');
  assert.equal(bbServer?.provider, 'bitbucket');
  assert.equal(bbServer?.project, 'CORE');
  assert.equal(bbServer?.repo, 'gateway');
  assert.equal(bbServer?.prId, 18);
  assert.equal(
    bbServer?.apiBaseUrl,
    'https://stash.corp.internal/rest/api/1.0/projects/CORE/repos/gateway',
  );

  assert.equal(parseGitLabMrUrl('https://gitlab.com/group/repo/-/merge_requests'), null);
  assert.equal(parseBitbucketPrUrl('https://bitbucket.org/acme/backend/pull-requests'), null);
});

test('extractKeyLinesFromPatch extracts added and removed diff lines', async () => {
  const { extractKeyLinesFromPatch } = await loadTs('src/api/github-pr.ts');
  const patch = [
    '@@ -10,4 +10,5 @@',
    ' unchanged line',
    '-const oldName = 1;',
    '+const newName = 2;',
    '+export const ready = true;',
  ].join('\n');

  assert.deepEqual(extractKeyLinesFromPatch(patch), [
    '- const oldName = 1;',
    '+ const newName = 2;',
    '+ export const ready = true;',
  ]);
  assert.equal(extractKeyLinesFromPatch(patch, 2).length, 2);
});

test('extractKeyChangedLines defaults to unlimited and respects explicit maxLines', async () => {
  const { extractKeyChangedLines } = await loadTs(
    'src/features/pr-chapters/utils/diff-trimmer.ts',
  );
  const bigNewFile = Array.from({ length: 40 }, (_, i) => `export const line${i} = ${i};`).join('\n');
  assert.equal(extractKeyChangedLines('', bigNewFile).length, 40);
  assert.equal(extractKeyChangedLines('', bigNewFile, 0).length, 40);
  assert.ok(extractKeyChangedLines('', bigNewFile, 10).length <= 10);
});

test('buildChapterCacheKey scopes by repo + prId + iteration + mode', async () => {
  const { buildChapterCacheKey, buildReadProgressKey } = await loadTs(
    'src/features/pr-chapters/utils/cache-key.ts',
  );
  const ctx = { org: 'o', project: 'p', repo: 'r', prId: 7 };
  assert.notEqual(
    buildChapterCacheKey(ctx, 3, 'full'),
    buildChapterCacheKey(ctx, 4, 'full'),
  );
  assert.notEqual(
    buildChapterCacheKey(ctx, 3, 'full'),
    buildChapterCacheKey(ctx, 3, 'incremental'),
  );
  assert.ok(buildReadProgressKey(ctx, 3).includes('r#7@iter3'));
});

test('normalizeAndValidateChapters allows multi-chapter files and drops hallucinated paths', async () => {
  const { normalizeAndValidateChapters } = await loadTs('src/api/chapter-llm.ts');
  const changes = [
    { path: '/src/a.ts', changeType: 'edit', keyLines: [] },
    { path: '/src/b.ts', changeType: 'add', keyLines: [] },
    { path: '/src/c.ts', changeType: 'edit', keyLines: [] },
  ];

  const result = normalizeAndValidateChapters(
    [
      {
        title: 'Auth',
        summary: 'Updates token parsing.',
        files: ['/src/a.ts', '/src/fake.ts'],
        keyFiles: ['/src/a.ts', '/src/not-in-chapter.ts'],
      },
      { title: 'API', summary: 'Adds endpoint and shared helper.', files: ['/src/a.ts', '/src/b.ts'] },
    ],
    changes,
  );

  assert.equal(result.length, 3);
  assert.deepEqual(result[0].files, ['/src/a.ts']);
  assert.deepEqual(result[0].keyFiles, ['/src/a.ts']);
  assert.deepEqual(result[1].files, ['/src/a.ts', '/src/b.ts']);
  assert.equal(result[2].title, 'Other changes');
  assert.deepEqual(result[2].files, ['/src/c.ts']);
});

test('buildAdoFileUrl builds Files tab link with optional incremental params', async () => {
  const { buildAdoFileUrl } = await loadTs('src/features/pr-chapters/utils/ado-navigator.ts');
  const ctx = {
    origin: 'https://dev.azure.com',
    org: 'o',
    project: 'p',
    repo: 'r',
    prId: 12,
    apiBaseUrl: 'https://dev.azure.com/o/p/_apis/git/repositories/r',
    prBaseUrl: 'https://dev.azure.com/o/p/_git/r/pullrequest/12',
  };

  const fullUrl = new URL(
    buildAdoFileUrl(ctx, 'src/index.ts', { compareMode: 'full', iterationId: 3, baseIterationId: 2 }),
  );
  assert.equal(fullUrl.searchParams.get('_a'), 'files');
  assert.equal(fullUrl.searchParams.get('path'), '/src/index.ts');
  assert.equal(fullUrl.searchParams.get('iteration'), null);

  const incUrl = new URL(
    buildAdoFileUrl(ctx, '/src/index.ts', { compareMode: 'incremental', iterationId: 3, baseIterationId: 2 }),
  );
  assert.equal(incUrl.searchParams.get('iteration'), '3');
  assert.equal(incUrl.searchParams.get('base'), '2');
});

test('findMatchingTreeRowIndex resolves compacted folder paths and duplicate filenames', async () => {
  const { findMatchingTreeRowIndex } = await loadTs(
    'src/features/pr-chapters/utils/ado-navigator.ts',
  );
  const rows = [
    { level: 1, label: 'sources' },
    { level: 2, label: 'dev/Cafe' },
    { level: 3, label: 'doc/Meltdown' },
    { level: 4, label: 'index.md' },
    { level: 3, label: 'src/Workflows' },
    { level: 4, label: 'index.md' },
  ];

  assert.equal(findMatchingTreeRowIndex(rows, '/sources/dev/Cafe/doc/Meltdown/index.md'), 3);
  assert.equal(findMatchingTreeRowIndex(rows, '/sources/dev/Cafe/src/Workflows/index.md'), 5);
  assert.equal(findMatchingTreeRowIndex(rows, '/sources/dev/Cafe/missing.cs'), -1);
});

test('isSamePrContext ignores query-string changes on the same PR', async () => {
  const { parseAdoPrUrl, isSamePrContext } = await loadTs('src/hooks/useAdoPrContext.ts');
  const a = parseAdoPrUrl('https://dev.azure.com/o/p/_git/r/pullrequest/42?_a=files&path=/a.ts');
  const b = parseAdoPrUrl('https://dev.azure.com/o/p/_git/r/pullrequest/42?_a=files&path=/b.ts');
  const c = parseAdoPrUrl('https://dev.azure.com/o/p/_git/r/pullrequest/43?_a=files');

  assert.equal(isSamePrContext(a, b), true);
  assert.equal(isSamePrContext(a, c), false);
});

test('openai-provider resolves /models and /chat/completions from base or full URL', async () => {
  const { resolveChatCompletionsUrl, resolveModelsUrl } = await loadTs('src/api/openai-provider.ts');

  assert.equal(resolveModelsUrl('https://api.openai.com/v1/'), 'https://api.openai.com/v1/models');
  assert.equal(
    resolveModelsUrl('https://api.openai.com/v1/chat/completions'),
    'https://api.openai.com/v1/models',
  );
  assert.equal(
    resolveChatCompletionsUrl('https://api.openai.com/v1'),
    'https://api.openai.com/v1/chat/completions',
  );
  assert.equal(
    resolveChatCompletionsUrl('http://localhost:11434/v1/models'),
    'http://localhost:11434/v1/chat/completions',
  );
});

test('settings normalization and validation sanitize stored data and reject invalid saves', async () => {
  const { normalizeSettings, validateSettingsForSave } = await loadTs('src/config/settings.ts');

  const normalized = normalizeSettings({
    mode: 'mock',
    endpoint: '  https://api.openai.com/v1  ',
    apiKey: ' sk-test ',
    model: ' gpt-4o ',
    language: 'invalid',
    reasoningEffort: 'extreme',
    maxDiffFiles: -5,
    maxDiffLinesPerFile: '12.9',
    timeoutSeconds: 9999,
  });
  assert.equal('mode' in normalized, false);
  assert.equal(normalized.endpoint, 'https://api.openai.com/v1');
  assert.equal(normalized.apiKey, 'sk-test');
  assert.equal(normalized.model, 'gpt-4o');
  assert.equal(normalized.language, 'en');
  assert.equal(normalized.reasoningEffort, 'default');
  assert.equal(normalized.maxDiffFiles, 0);
  assert.equal(normalized.maxDiffLinesPerFile, 12);
  assert.equal(normalized.timeoutSeconds, 600);

  assert.equal(validateSettingsForSave({ ...normalized, endpoint: '   ' }).ok, false);
  assert.equal(validateSettingsForSave({ ...normalized, endpoint: 'ftp://example.com' }).ok, false);
  assert.equal(validateSettingsForSave({ ...normalized, model: '  ' }).ok, false);
  assert.equal(validateSettingsForSave({ ...normalized, timeoutSeconds: 5 }).ok, false);
  assert.equal(validateSettingsForSave(normalized).ok, true);
});
