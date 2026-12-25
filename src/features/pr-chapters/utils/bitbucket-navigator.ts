import type { PrContext } from '../../../types/pr-chapters';

export function buildBitbucketFileUrl(ctx: PrContext, filePath: string): string {
  const cleanPath = filePath.replace(/^\/+/, '');
  return `${ctx.prBaseUrl}#chg-${encodeURIComponent(cleanPath)}`;
}

export function navigateToBitbucketFile(ctx: PrContext, filePath: string): void {
  const cleanPath = filePath.replace(/^\/+/, '');
  const anchorId = `chg-${cleanPath}`;

  const byId = document.getElementById(anchorId);
  if (byId) {
    byId.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }

  const escaped = CSS.escape(cleanPath);
  const byAttr =
    document.querySelector<HTMLElement>(`[data-filepath="${escaped}"]`) ??
    document.querySelector<HTMLElement>(`[data-path="${escaped}"]`) ??
    document.querySelector<HTMLAnchorElement>(`a[href$="#chg-${encodeURIComponent(cleanPath)}"]`);
  if (byAttr) {
    byAttr.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (byAttr.tagName === 'A' || byAttr.tagName === 'BUTTON') {
      byAttr.click();
    }
    return;
  }

  window.location.assign(buildBitbucketFileUrl(ctx, cleanPath));
}
