import type { PrContext } from '../../../types/pr-chapters';

export function buildGitLabFileUrl(ctx: PrContext, filePath: string): string {
  const cleanPath = filePath.replace(/^\/+/, '');
  return `${ctx.prBaseUrl}/diffs?file=${encodeURIComponent(cleanPath)}`;
}

export function navigateToGitLabFile(ctx: PrContext, filePath: string): void {
  const cleanPath = filePath.replace(/^\/+/, '');
  const escaped = CSS.escape(cleanPath);

  const byDataPath =
    document.querySelector<HTMLElement>(`.diff-file[data-path="${escaped}"]`) ??
    document.querySelector<HTMLElement>(`[data-path="${escaped}"]`);
  if (byDataPath) {
    byDataPath.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (byDataPath.tagName === 'A' || byDataPath.tagName === 'BUTTON') {
      byDataPath.click();
    }
    return;
  }

  const treeItem = document.querySelector<HTMLElement>(
    `.diff-tree-list [title="${escaped}"], .file-row[data-path="${escaped}"]`,
  );
  if (treeItem) {
    treeItem.click();
    return;
  }

  window.location.assign(buildGitLabFileUrl(ctx, cleanPath));
}
