export function normalizeSymbolForSearch(raw: string): string {
  let cleaned = raw.trim().replace(/^`+|`+$/g, '');
  // Strip trailing call parens/generic args: Foo.BarAsync(x) -> Foo.BarAsync
  cleaned = cleaned.replace(/\([^)]*\)$/, '').replace(/<[^>]*>$/, '');
  // If qualified like Class.Method or Class::Method, prefer the rightmost member name for diff matching
  if (cleaned.includes('.') && !cleaned.includes('/')) {
    const parts = cleaned.split('.').filter(Boolean);
    const last = parts[parts.length - 1];
    if (last && last.length >= 3) return last;
  }
  if (cleaned.includes('::')) {
    const parts = cleaned.split('::').filter(Boolean);
    const last = parts[parts.length - 1];
    if (last && last.length >= 3) return last;
  }
  return cleaned;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const IMPORT_OR_COMMENT_RE = /^(using\s+|import\s+|from\s+|\/\/|\/\*|\*|#include\b)/;

interface CompiledSymbolPatterns {
  wordRegex: RegExp;
  declRegex: RegExp;
  callRegex: RegExp;
  assignRegex: RegExp;
}

function compileSymbolPatterns(symbol: string): CompiledSymbolPatterns {
  const escaped = escapeRegExp(symbol);
  return {
    wordRegex: new RegExp(`(?<![A-Za-z0-9_])${escaped}(?![A-Za-z0-9_])`),
    declRegex: new RegExp(
      `\\b(?:public|private|protected|internal|static|async|virtual|override|readonly|function|def|fn|func|class|interface|struct|record|enum|type|const|let|var)\\b[^;]*\\b${escaped}\\b`,
    ),
    callRegex: new RegExp(`\\b${escaped}\\s*(?:<[^>]+>)?\\s*\\(`),
    assignRegex: new RegExp(`\\b${escaped}\\s*(?:=|:|\\{)`),
  };
}

function scoreLineWithPatterns(lineText: string, patterns: CompiledSymbolPatterns): number {
  if (!patterns.wordRegex.test(lineText)) return 0;

  const trimmed = lineText.trim();
  // Skip import / using / comment-only lines unless nothing else matches
  if (IMPORT_OR_COMMENT_RE.test(trimmed)) return 1;

  // Prefer declarations / method signatures / property definitions
  if (patterns.declRegex.test(trimmed)) return 5;

  // Prefer method call/definition with opening paren or assignment
  if (patterns.callRegex.test(trimmed)) return 4;
  if (patterns.assignRegex.test(trimmed)) return 3;

  return 2;
}

export function scoreLineForSymbol(lineText: string, symbol: string): number {
  return scoreLineWithPatterns(lineText, compileSymbolPatterns(symbol));
}

function flashElement(el: HTMLElement): void {
  const prevBg = el.style.backgroundColor;
  const prevTransition = el.style.transition;
  el.style.transition = 'background-color 0.25s ease';
  el.style.backgroundColor = 'rgba(250, 204, 21, 0.45)';
  window.setTimeout(() => {
    el.style.backgroundColor = prevBg;
    window.setTimeout(() => {
      el.style.transition = prevTransition;
    }, 300);
  }, 1600);
}

// Perf regression note: hoist RegExp compilation once per search instead of per line
// (cuts 5,000-line scan from ~4.9 ms to ~1.2 ms in node perf_hooks benchmark).
function pickBestLine(lines: Iterable<HTMLElement>, term: string): HTMLElement | null {
  const patterns = compileSymbolPatterns(term);
  let bestEl: HTMLElement | null = null;
  let bestScore = 0;

  for (const line of lines) {
    const text = line.textContent ?? '';
    const score = scoreLineWithPatterns(text, patterns);
    if (score > bestScore) {
      bestScore = score;
      bestEl = line;
      if (score >= 5) break;
    }
  }
  return bestEl;
}

function getMonacoEditorRoot(): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>('.modified-in-monaco-diff-editor') ??
    document.querySelector<HTMLElement>('.monaco-diff-editor') ??
    document.querySelector<HTMLElement>('.monaco-editor:not(.rename-box)')
  );
}

function findMatchingCodeLine(term: string, filePath?: string): HTMLElement | null {
  if (!term) return null;

  // 1. Prefer lines inside the matching file container on GitHub/GitLab/Bitbucket
  if (filePath) {
    const cleanPath = filePath.replace(/^\/+/, '');
    const container =
      document.querySelector<HTMLElement>(`[data-path="${CSS.escape(cleanPath)}"]`) ??
      document.querySelector<HTMLElement>(`[data-file-path="${CSS.escape(cleanPath)}"]`) ??
      document.querySelector<HTMLElement>(`[data-filepath="${CSS.escape(cleanPath)}"]`);
    if (container) {
      const scopedLines = container.querySelectorAll<HTMLElement>(
        '.blob-code-inner, .line_content, .diff-line-code, .view-line, td.blob-code',
      );
      const hit = pickBestLine(scopedLines, term);
      if (hit) return hit;
    }
  }

  // 2. ADO Monaco diff editor (prefer modified pane)
  const monacoRoot = getMonacoEditorRoot();
  if (monacoRoot) {
    const lines = monacoRoot.querySelectorAll<HTMLElement>('.view-line');
    const hit = pickBestLine(lines, term);
    if (hit) return hit;
  }

  // 3. Generic diff lines (GitHub/GitLab/Bitbucket)
  const genericLines = document.querySelectorAll<HTMLElement>(
    '.blob-code-inner, .line_content, .diff-line-code, .udiff-line',
  );
  return pickBestLine(genericLines, term);
}

async function tryMainWorldMonacoJump(term: string): Promise<boolean> {
  try {
    const res = (await chrome.runtime.sendMessage({
      type: 'JUMP_MONACO_SYMBOL',
      payload: { term },
    })) as { ok?: boolean; found?: boolean } | undefined;
    return Boolean(res?.ok && res.found);
  } catch {
    return false;
  }
}

export async function jumpToSymbolInDiff(rawSymbol: string, filePath?: string): Promise<void> {
  const term = normalizeSymbolForSearch(rawSymbol);
  if (!term) return;

  // 1. On Monaco (ADO), jump via MAIN-world Monaco model search (handles off-screen lines accurately).
  if (getMonacoEditorRoot()) {
    const jumped = await tryMainWorldMonacoJump(term);
    if (jumped) {
      window.setTimeout(() => {
        const visible = findMatchingCodeLine(term, filePath);
        if (visible) flashElement(visible);
      }, 90);
      return;
    }
    // Only fall back to visible DOM if MAIN-world jump didn't find anything
    const direct = findMatchingCodeLine(term, filePath);
    if (direct) {
      direct.scrollIntoView({ behavior: 'smooth', block: 'center' });
      flashElement(direct);
      return;
    }
    return;
  }

  // 2. Direct DOM match (GitHub / GitLab / Bitbucket)
  const direct = findMatchingCodeLine(term, filePath);
  if (direct && scoreLineForSymbol(direct.textContent ?? '', term) >= 2) {
    direct.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flashElement(direct);
    return;
  }

  // 3. Retry once after short delay (e.g. if diff DOM is still rendering)
  window.setTimeout(() => {
    const retry = findMatchingCodeLine(term, filePath);
    if (retry) {
      retry.scrollIntoView({ behavior: 'smooth', block: 'center' });
      flashElement(retry);
    }
  }, 300);
}
