import type { PageRepoContext } from '../types/learn-more';

function decodeSafe(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function normalizeAdoVersionParam(version: string | null): string {
  if (!version) return '';
  const trimmed = version.trim();
  if (/^GB/i.test(trimmed)) return trimmed.slice(2);
  if (/^GC/i.test(trimmed)) return trimmed.slice(2);
  if (/^GT/i.test(trimmed)) return trimmed.slice(2);
  return trimmed;
}

export function extractPageRepoContext(
  href: string,
  pageTitle = '',
  domBranchHint = '',
): PageRepoContext {
  const cleanTitle = pageTitle.trim();
  const fallbackBranch = domBranchHint.trim();

  try {
    const url = new URL(href);
    const host = url.hostname.toLowerCase();
    const segments = url.pathname.split('/').filter(Boolean).map(decodeSafe);

    // GitHub / GitHub Enterprise patterns
    if (host === 'github.com' || host.endsWith('.github.com') || host.startsWith('github.')) {
      if (segments.length >= 2) {
        const owner = segments[0];
        const repo = segments[1];
        const repoUrl = `${url.origin}/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
        let branch = fallbackBranch;

        if ((segments[2] === 'blob' || segments[2] === 'tree' || segments[2] === 'commits') && segments[3]) {
          branch = segments[3];
        } else if (segments[2] === 'pull' && segments[3] && !branch) {
          branch = `PR #${segments[3]}`;
        } else if (segments[2] === 'compare' && segments[3]) {
          const compareTarget = segments.slice(3).join('/');
          const parts = compareTarget.split('...');
          branch = parts[parts.length - 1] || compareTarget;
        }

        return {
          host: 'github',
          repoUrl,
          branch,
          pageUrl: href,
          pageTitle: cleanTitle,
        };
      }
    }

    // Azure DevOps (dev.azure.com and *.visualstudio.com)
    const gitIdx = segments.indexOf('_git');
    if (
      (host === 'dev.azure.com' || host.endsWith('.visualstudio.com')) &&
      gitIdx >= 1 &&
      gitIdx + 1 < segments.length
    ) {
      const prefix = segments
        .slice(0, gitIdx)
        .map(encodeURIComponent)
        .join('/');
      const repo = segments[gitIdx + 1];
      const repoUrl = `${url.origin}/${prefix}/_git/${encodeURIComponent(repo)}`;

      let branch = normalizeAdoVersionParam(url.searchParams.get('version')) || fallbackBranch;
      if (!branch && segments[gitIdx + 2]?.toLowerCase() === 'pullrequest' && segments[gitIdx + 3]) {
        branch = `PR #${segments[gitIdx + 3]}`;
      }

      return {
        host: 'ado',
        repoUrl,
        branch,
        pageUrl: href,
        pageTitle: cleanTitle,
      };
    }

    // GitLab (gitlab.com and self-hosted, including custom domains using /-/)
    const dashIdx = segments.indexOf('-');
    const isGitLabPath =
      dashIdx >= 2 &&
      ['blob', 'tree', 'merge_requests', 'commit', 'commits'].includes(
        segments[dashIdx + 1]?.toLowerCase() ?? '',
      );
    if (host === 'gitlab.com' || host.includes('gitlab') || isGitLabPath) {
      const repoSegments = dashIdx > 0 ? segments.slice(0, dashIdx) : segments.slice(0, 2);
      if (repoSegments.length >= 2) {
        const repoUrl = `${url.origin}/${repoSegments.map(encodeURIComponent).join('/')}`;
        let branch = fallbackBranch;
        if (
          dashIdx > 0 &&
          (segments[dashIdx + 1] === 'blob' || segments[dashIdx + 1] === 'tree') &&
          segments[dashIdx + 2]
        ) {
          branch = segments[dashIdx + 2];
        } else if (
          dashIdx > 0 &&
          segments[dashIdx + 1] === 'merge_requests' &&
          segments[dashIdx + 2] &&
          !branch
        ) {
          branch = `MR !${segments[dashIdx + 2]}`;
        }

        return {
          host: 'gitlab',
          repoUrl,
          branch,
          pageUrl: href,
          pageTitle: cleanTitle,
        };
      }
    }

    // Bitbucket Server / Data Center: /projects/<P>/repos/<R>/... or /users/<U>/repos/<R>/...
    if (
      segments.length >= 4 &&
      (segments[0].toLowerCase() === 'projects' || segments[0].toLowerCase() === 'users') &&
      segments[2].toLowerCase() === 'repos'
    ) {
      const repoUrl = `${url.origin}/${segments[0]}/${encodeURIComponent(segments[1])}/repos/${encodeURIComponent(segments[3])}`;
      let branch = url.searchParams.get('at')?.replace(/^refs\/heads\//, '') || fallbackBranch;
      if (!branch && segments[4] === 'pull-requests' && segments[5]) {
        branch = `PR #${segments[5]}`;
      }
      return {
        host: 'bitbucket',
        repoUrl,
        branch,
        pageUrl: href,
        pageTitle: cleanTitle,
      };
    }

    // Bitbucket Cloud
    if (host === 'bitbucket.org' || host.includes('bitbucket')) {
      if (segments.length >= 2) {
        const repoUrl = `${url.origin}/${encodeURIComponent(segments[0])}/${encodeURIComponent(segments[1])}`;
        let branch = fallbackBranch;
        if (segments[2] === 'src' && segments[3]) {
          branch = segments[3];
        } else if (segments[2] === 'pull-requests' && segments[3] && !branch) {
          branch = `PR #${segments[3]}`;
        }
        return {
          host: 'bitbucket',
          repoUrl,
          branch,
          pageUrl: href,
          pageTitle: cleanTitle,
        };
      }
    }

    return {
      host: 'web',
      repoUrl: `${url.origin}${url.pathname}`,
      branch: fallbackBranch,
      pageUrl: href,
      pageTitle: cleanTitle,
    };
  } catch {
    return {
      host: 'web',
      repoUrl: href,
      branch: fallbackBranch,
      pageUrl: href,
      pageTitle: cleanTitle,
    };
  }
}

export function detectDomBranchHint(doc: Document): string {
  const selectors = [
    // GitHub PR head branch or branch picker
    '.head-ref',
    '[data-testid="anchor-button"] span.ref-selector-button-text-container',
    'button[id="branch-picker-repos-header-ref-selector"] span',
    // Azure DevOps PR source branch or repo branch dropdown
    '.repos-pr-header-branch-link',
    '[aria-label*="source branch" i]',
    '.vc-branches-container button',
  ];

  for (const selector of selectors) {
    const el = doc.querySelector(selector);
    const text = el?.textContent?.trim();
    if (text && text.length > 0 && text.length <= 120) {
      return text;
    }
  }
  return '';
}
