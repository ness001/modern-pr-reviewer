import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './helpers/load-ts.mjs';

test('extractPageRepoContext parses GitHub, ADO, GitLab, Bitbucket, and generic web URLs', async () => {
  const { extractPageRepoContext } = await loadTs('src/features/learn-more/utils/repo-context.ts');

  const gh = extractPageRepoContext(
    'https://github.com/vercel/next.js/blob/canary/packages/next/src/index.ts',
    'next.js',
  );
  assert.equal(gh.host, 'github');
  assert.equal(gh.repoUrl, 'https://github.com/vercel/next.js');
  assert.equal(gh.branch, 'canary');

  const ghPr = extractPageRepoContext('https://github.com/org/repo/pull/123', 'PR', 'feat/auth');
  assert.equal(ghPr.branch, 'feat/auth');

  const ado = extractPageRepoContext(
    'https://dev.azure.com/myorg/myproj/_git/myrepo?path=/src/app.ts&version=GBrelease/1.2',
  );
  assert.equal(ado.host, 'ado');
  assert.equal(ado.repoUrl, 'https://dev.azure.com/myorg/myproj/_git/myrepo');
  assert.equal(ado.branch, 'release/1.2');

  const gl = extractPageRepoContext(
    'https://gitlab.com/group/sub/project/-/blob/main/README.md',
  );
  assert.equal(gl.host, 'gitlab');
  assert.equal(gl.repoUrl, 'https://gitlab.com/group/sub/project');
  assert.equal(gl.branch, 'main');

  const bb = extractPageRepoContext('https://bitbucket.org/team/service/src/develop/main.go');
  assert.equal(bb.host, 'bitbucket');
  assert.equal(bb.repoUrl, 'https://bitbucket.org/team/service');
  assert.equal(bb.branch, 'develop');

  const web = extractPageRepoContext('https://developer.mozilla.org/en-US/docs/Web/API/ShadowRoot');
  assert.equal(web.host, 'web');
  assert.equal(web.repoUrl, 'https://developer.mozilla.org/en-US/docs/Web/API/ShadowRoot');
  assert.equal(web.branch, '');
});

test('buildLearnMorePrompt includes repoUrl, branch, pageUrl, question, and selected content', async () => {
  const { buildLearnMorePrompt, DEFAULT_LEARN_QUESTION } = await loadTs(
    'src/features/learn-more/utils/prompt-builder.ts',
  );

  const prompt = buildLearnMorePrompt({
    repoUrl: 'https://github.com/acme/app',
    branch: 'feat/cache',
    pageUrl: 'https://github.com/acme/app/blob/feat/cache/src/cache.ts',
    selection: 'const ttl = 300;',
    question: 'Why is ttl set to 300?',
  });

  assert.ok(prompt.includes('Repository URL: https://github.com/acme/app'));
  assert.ok(prompt.includes('Branch: feat/cache'));
  assert.ok(prompt.includes('Question: Why is ttl set to 300?'));
  assert.ok(prompt.includes('const ttl = 300;'));

  const defaultPrompt = buildLearnMorePrompt({
    repoUrl: '',
    branch: '',
    pageUrl: 'https://example.com',
    selection: 'ShadowRoot',
    question: '',
  });
  assert.ok(defaultPrompt.includes(`Question: ${DEFAULT_LEARN_QUESTION}`));
});

test('extractLocalConcepts and normalizeConcepts return deduplicated concept items', async () => {
  const { extractLocalConcepts, normalizeConcepts } = await loadTs(
    'src/features/learn-more/utils/concepts-extractor.ts',
  );

  const sample =
    'ShadowRoot isolates DOM styles. ServiceWorker handles OIDC token refresh and RBAC checks. ShadowRoot also keeps shadow-dom clean.';
  const local = extractLocalConcepts(sample, 8);
  assert.ok(local.length >= 3);
  assert.ok(local.some((c) => c.term === 'ShadowRoot'));
  assert.ok(local.some((c) => c.term === 'OIDC'));

  const normalized = normalizeConcepts(
    [
      { term: 'ShadowRoot', category: 'DOM', summary: 'Encapsulates styles.' },
      { term: 'shadowroot', category: 'DOM', summary: 'Duplicate should be ignored.' },
      { term: 'OIDC', category: 'Security', summary: 'Identity layer over OAuth 2.0.' },
    ],
    sample,
  );
  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].term, 'ShadowRoot');
  assert.equal(normalized[1].term, 'OIDC');
});

test('groupConceptsByCategory groups concepts and sorts by group size', async () => {
  const { groupConceptsByCategory } = await loadTs(
    'src/features/learn-more/utils/concepts-extractor.ts',
  );
  const groups = groupConceptsByCategory([
    { term: 'launchToken', category: 'Identifier', summary: 'Tracks launch.' },
    { term: 'IPC', category: 'Acronym', summary: 'Inter-process communication.' },
    { term: 'paneKey', category: 'Identifier', summary: 'Identifies pane.' },
    { term: 'Ownership', summary: 'Uncategorized concept.' },
  ]);

  assert.equal(groups.length, 3);
  assert.equal(groups[0].group, 'Identifier');
  assert.equal(groups[0].items.length, 2);
  assert.ok(groups.some((g) => g.group === 'General' && g.items[0].term === 'Ownership'));
});

test('tokenizeInlineCode renders only explicit backtick spans as inline code', async () => {
  const { tokenizeInlineCode, isCodeSymbol } = await loadTs('src/utils/inline-code.ts');

  assert.equal(isCodeSymbol('launchToken'), true);
  assert.equal(isCodeSymbol('PrChaptersDrawer'), true);
  assert.equal(isCodeSymbol('launch-evidence'), true);
  assert.equal(isCodeSymbol('Session Lifecycle'), false);

  const segs = tokenizeInlineCode(
    'Updates `launchToken` and plain SmokeTest in `src/main/server.ts`.',
  );
  const codeTexts = segs.filter((s) => s.isCode).map((s) => s.text);
  assert.deepEqual(codeTexts, ['launchToken', 'src/main/server.ts']);
});

test('language-aware prompts and UI strings switch between English and Chinese', async () => {
  const { getChaptersSystemPrompt, getExplainSystemPrompt, getConceptsSystemPrompt, buildLearnMorePrompt } =
    await loadTs('src/config/prompts.ts');
  const { getUiStrings } = await loadTs('src/config/i18n.ts');

  assert.ok(getChaptersSystemPrompt('zh').includes('简体中文'));
  assert.ok(getExplainSystemPrompt('en').includes('English'));
  assert.ok(getConceptsSystemPrompt('zh').includes('简体中文'));

  const zhPrompt = buildLearnMorePrompt({
    repoUrl: 'https://github.com/stablyai/orca',
    branch: 'main',
    pageUrl: 'https://github.com/stablyai/orca/pull/82225/changes',
    selection: 'launchToken',
    question: '',
    language: 'zh',
  });
  assert.ok(zhPrompt.includes('简洁解释这段内容'));

  assert.equal(getUiStrings('en').tabAllChanges, 'All changes');
  assert.equal(getUiStrings('zh').tabAllChanges, '全部变更');
});

test('parseStructuredBlocks splits bullet lists and paragraphs cleanly', async () => {
  const { parseStructuredBlocks } = await loadTs('src/components/InlineCodeText.tsx');
  const blocks = parseStructuredBlocks(
    '- Adds `SendProbeAsync()` with a 5s timeout.\n- Check `RetryPolicy` on 5xx responses.',
  );
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].type, 'bullets');
  assert.equal(blocks[0].items.length, 2);
});

test('inline code links use inline flow and left alignment so long symbols wrap cleanly', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server');
  const React = await import('react');
  const { InlineCodeText } = await loadTs('src/components/InlineCodeText.tsx');
  const { DRAWER_STYLES } = await loadTs('src/content/styles.ts');

  const html = renderToStaticMarkup(
    React.createElement(InlineCodeText, {
      text: 'Check `ShouldReadAndFilterFailedRequestCategoryHeader`: when enabled.',
      onSymbolClick: () => {},
      symbolTitle: 'Jump to symbol',
    }),
  );

  assert.match(html, /<span[^>]*role="button"[^>]*tabIndex="0"[^>]*class="mpr-inline-code mpr-inline-code-link"/i);
  assert.doesNotMatch(html, /<button[^>]*mpr-inline-code-link/i);
  assert.match(DRAWER_STYLES, /\.mpr-inline-code\s*\{[^}]*overflow-wrap:\s*anywhere/s);
  assert.match(DRAWER_STYLES, /\.mpr-inline-code\s*\{[^}]*box-decoration-break:\s*clone/s);
  assert.match(DRAWER_STYLES, /\.mpr-inline-code-link\s*\{[^}]*text-align:\s*left/s);
});

test('normalizeSymbolForSearch and scoreLineForSymbol prioritize declarations over imports', async () => {
  const { normalizeSymbolForSearch, scoreLineForSymbol } = await loadTs(
    'src/features/pr-chapters/utils/symbol-navigator.ts',
  );
  assert.equal(normalizeSymbolForSearch('`SmokeTestLoadService.RunAsync(ct)`'), 'RunAsync');
  assert.equal(normalizeSymbolForSearch('HeatingState.LastHealthCheckUtc'), 'LastHealthCheckUtc');
  assert.equal(normalizeSymbolForSearch('launchToken'), 'launchToken');

  const importScore = scoreLineForSymbol('using Workflows.Meltdown.RunAsync;', 'RunAsync');
  const declScore = scoreLineForSymbol('public async Task RunAsync(CancellationToken ct)', 'RunAsync');
  const partialScore = scoreLineForSymbol('public void RunAsyncHelper()', 'RunAsync');

  assert.equal(partialScore, 0);
  assert.ok(declScore > importScore);
});
