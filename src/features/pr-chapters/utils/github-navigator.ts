import type { PrContext } from '../../../types/pr-chapters';

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function buildGitHubFileUrl(ctx: PrContext, filePath: string): Promise<string> {
  const cleanPath = filePath.replace(/^\/+/, '');
  const hash = await sha256Hex(cleanPath);
  const currentPath = window.location.pathname;
  const tabSegment = currentPath.includes('/changes') ? 'changes' : 'files';
  return `${ctx.prBaseUrl}/${tabSegment}#diff-${hash}`;
}

function tryScrollToGitHubDiff(filePath: string, diffAnchorId: string): boolean {
  const cleanPath = filePath.replace(/^\/+/, '');

  const byAnchor = document.getElementById(diffAnchorId);
  if (byAnchor) {
    byAnchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return true;
  }

  const byDataPath =
    document.querySelector<HTMLElement>(`[data-path="${CSS.escape(cleanPath)}"]`) ??
    document.querySelector<HTMLElement>(`[data-file-path="${CSS.escape(cleanPath)}"]`);
  if (byDataPath) {
    byDataPath.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (byDataPath.tagName === 'A' || byDataPath.tagName === 'BUTTON') {
      byDataPath.click();
    }
    return true;
  }

  const byHref = document.querySelector<HTMLAnchorElement>(`a[href$="#${diffAnchorId}"]`);
  if (byHref) {
    byHref.click();
    return true;
  }

  return false;
}

export async function navigateToGitHubFile(ctx: PrContext, filePath: string): Promise<void> {
  const cleanPath = filePath.replace(/^\/+/, '');
  const hash = await sha256Hex(cleanPath);
  const anchorId = `diff-${hash}`;

  if (tryScrollToGitHubDiff(cleanPath, anchorId)) {
    return;
  }

  const targetUrl = await buildGitHubFileUrl(ctx, cleanPath);
  window.location.assign(targetUrl);
}
