import type { AdoPrContext, CompareMode } from '../../../types/pr-chapters';

export function buildAdoFileUrl(
  ctx: AdoPrContext,
  filePath: string,
  options?: {
    compareMode: CompareMode;
    iterationId: number;
    baseIterationId: number | null;
  },
): string {
  const normalized = filePath.startsWith('/') ? filePath : `/${filePath}`;
  const url = new URL(ctx.prBaseUrl);
  url.searchParams.set('_a', 'files');
  url.searchParams.set('path', normalized);

  if (options?.compareMode === 'incremental' && options.baseIterationId) {
    url.searchParams.set('iteration', String(options.iterationId));
    url.searchParams.set('base', String(options.baseIterationId));
  } else {
    url.searchParams.delete('iteration');
    url.searchParams.delete('base');
  }

  return url.toString();
}

export interface TreeRowEntry {
  level: number;
  label: string;
}

export function findMatchingTreeRowIndex(rows: TreeRowEntry[], targetPath: string): number {
  const normalized = targetPath.replace(/^\/+/, '').toLowerCase();
  const stack: string[] = [];

  for (let i = 0; i < rows.length; i += 1) {
    const { level, label } = rows[i];
    const cleanLabel = label.trim().replace(/^\/+|\/+$/g, '');
    if (!cleanLabel) continue;

    while (stack.length >= level) stack.pop();
    stack.push(cleanLabel);

    const fullPath = stack.join('/').toLowerCase();
    if (fullPath === normalized) return i;
  }

  return -1;
}

function getTreeRowLabel(row: Element): string {
  const cell = row.querySelector('td.bolt-tree-cell');
  const labelEl = cell?.querySelector('.text-ellipsis span, .text-ellipsis');
  return (labelEl?.textContent ?? cell?.textContent ?? '').trim();
}

function tryClickAdoTreeRow(filePath: string): boolean {
  const rowEls = Array.from(
    document.querySelectorAll<HTMLElement>('.repos-changes-explorer-tree tr[role="row"]'),
  );
  if (rowEls.length === 0) return false;

  const entries: TreeRowEntry[] = rowEls.map((row) => ({
    level: Number.parseInt(row.getAttribute('aria-level') ?? '1', 10) || 1,
    label: getTreeRowLabel(row),
  }));

  const matchIdx = findMatchingTreeRowIndex(entries, filePath);
  if (matchIdx < 0) return false;

  const targetRow = rowEls[matchIdx];
  targetRow.scrollIntoView({ block: 'nearest' });
  targetRow.click();
  return true;
}

function waitForTreeAndClick(filePath: string, timeoutMs = 1500): Promise<boolean> {
  if (tryClickAdoTreeRow(filePath)) return Promise.resolve(true);

  return new Promise((resolve) => {
    const deadline = Date.now() + timeoutMs;
    const poll = () => {
      if (tryClickAdoTreeRow(filePath)) {
        resolve(true);
        return;
      }
      if (Date.now() >= deadline) {
        resolve(false);
        return;
      }
      window.setTimeout(poll, 80);
    };
    window.setTimeout(poll, 80);
  });
}

function getFileBaseName(filePath: string): string {
  const parts = filePath.split('/').filter(Boolean);
  return parts[parts.length - 1] ?? filePath;
}

function getDiffEditorRoot(): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>('.modified-in-monaco-diff-editor') ??
    document.querySelector<HTMLElement>('.monaco-diff-editor')
  );
}

function sendCtrlHome(editorRoot: HTMLElement): void {
  const textarea = editorRoot.querySelector<HTMLTextAreaElement>('textarea.inputarea');
  if (!textarea) return;
  textarea.focus({ preventScroll: true });
  const init: KeyboardEventInit = {
    key: 'Home',
    code: 'Home',
    ctrlKey: true,
    bubbles: true,
    cancelable: true,
  };
  textarea.dispatchEvent(new KeyboardEvent('keydown', init));
  textarea.dispatchEvent(new KeyboardEvent('keyup', init));
}

function hasRenderedLines(): boolean {
  const root =
    getDiffEditorRoot() ?? document.querySelector<HTMLElement>('.monaco-editor:not(.rename-box)');
  if (!root) return false;
  return root.querySelector('.view-line') !== null;
}

function waitForFileEditorReady(filePath: string, timeoutMs = 4000): Promise<void> {
  const fileName = getFileBaseName(filePath).toLowerCase();
  return new Promise((resolve) => {
    const deadline = Date.now() + timeoutMs;
    const poll = () => {
      const toolbarText = (
        document.querySelector('.repos-compare-toolbar')?.textContent ?? ''
      ).toLowerCase();
      if (toolbarText.includes(fileName) && hasRenderedLines()) {
        window.setTimeout(resolve, 220);
        return;
      }
      if (Date.now() >= deadline) {
        resolve();
        return;
      }
      window.setTimeout(poll, 80);
    };
    window.setTimeout(poll, 80);
  });
}

async function scrollToFirstChange(filePath: string): Promise<void> {
  await waitForFileEditorReady(filePath);

  const diffRoot = getDiffEditorRoot();
  if (!diffRoot) {
    // Newly added or deleted file rendered in single Monaco editor: jump to line 1.
    const singleEditor = document.querySelector<HTMLElement>('.monaco-editor:not(.rename-box)');
    if (singleEditor) sendCtrlHome(singleEditor);
    return;
  }

  // Move cursor to top of file via keyboard event, then use ADO's native "Next difference"
  // button so Monaco scrolls cleanly to the first changed hunk without touching scrollbar DOM.
  sendCtrlHome(diffRoot);
  await new Promise((r) => window.setTimeout(r, 120));

  const nextDiffBtn = document.querySelector<HTMLButtonElement>(
    'button[aria-label="Next difference"]',
  );
  if (nextDiffBtn && !nextDiffBtn.disabled && nextDiffBtn.getAttribute('aria-disabled') !== 'true') {
    nextDiffBtn.click();
  }
}

export async function navigateToAdoFile(
  ctx: AdoPrContext,
  filePath: string,
  options?: {
    compareMode: CompareMode;
    iterationId: number;
    baseIterationId: number | null;
    skipScrollToFirstChange?: boolean;
  },
): Promise<void> {
  const targetUrl = buildAdoFileUrl(ctx, filePath, options);
  const current = new URL(window.location.href);
  const wantsIncremental =
    options?.compareMode === 'incremental' && Boolean(options.baseIterationId);
  const hasSameIterationScope = wantsIncremental
    ? current.searchParams.get('iteration') === String(options?.iterationId) &&
      current.searchParams.get('base') === String(options?.baseIterationId)
    : !current.searchParams.get('iteration') && !current.searchParams.get('base');

  if (hasSameIterationScope) {
    const currentPath = (current.searchParams.get('path') ?? '').replace(/^\/+/, '').toLowerCase();
    const targetClean = filePath.replace(/^\/+/, '').toLowerCase();
    const alreadyOnFile =
      current.searchParams.get('_a') === 'files' &&
      currentPath === targetClean &&
      hasRenderedLines();

    if (alreadyOnFile && options?.skipScrollToFirstChange) {
      return;
    }

    if (tryClickAdoTreeRow(filePath)) {
      if (options?.skipScrollToFirstChange) {
        await waitForFileEditorReady(filePath);
      } else {
        await scrollToFirstChange(filePath);
      }
      return;
    }

    const filesTab = document.querySelector<HTMLAnchorElement>('a[href*="_a=files"]');
    if (filesTab) {
      filesTab.click();
      if (await waitForTreeAndClick(filePath)) {
        if (options?.skipScrollToFirstChange) {
          await waitForFileEditorReady(filePath);
        } else {
          await scrollToFirstChange(filePath);
        }
        return;
      }
    }
  }

  // Fallback when switching iteration scope or if the file row is virtualized/collapsed in ADO's tree.
  window.location.assign(targetUrl);
}
