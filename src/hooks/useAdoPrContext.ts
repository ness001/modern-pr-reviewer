import { useEffect, useState } from 'react';
import type { PrContext } from '../types/pr-chapters';

export function parseAdoPrUrl(href: string): PrContext | null {
  try {
    const url = new URL(href);
    const host = url.hostname.toLowerCase();
    if (host !== 'dev.azure.com' && !host.endsWith('.visualstudio.com')) return null;

    const segments = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    const gitIdx = segments.indexOf('_git');
    if (gitIdx < 1 || gitIdx + 3 >= segments.length) return null;
    if (segments[gitIdx + 2].toLowerCase() !== 'pullrequest') return null;

    const prId = Number.parseInt(segments[gitIdx + 3], 10);
    if (!Number.isFinite(prId) || prId <= 0) return null;

    const isDevAzure = host === 'dev.azure.com';
    const prefixSegments = segments.slice(0, gitIdx);
    const org = isDevAzure ? prefixSegments[0] : host.split('.')[0];
    const project = prefixSegments[prefixSegments.length - 1];
    const repo = segments[gitIdx + 1];
    if (!org || !project || !repo) return null;

    const encodedPrefix = prefixSegments.map(encodeURIComponent).join('/');
    const prefix = `${url.origin}/${encodedPrefix}`;

    return {
      provider: 'ado',
      origin: url.origin,
      org,
      project,
      repo,
      prId,
      apiBaseUrl: `${prefix}/_apis/git/repositories/${encodeURIComponent(repo)}`,
      prBaseUrl: `${prefix}/_git/${encodeURIComponent(repo)}/pullrequest/${prId}`,
    };
  } catch {
    return null;
  }
}

export function parseGitHubPrUrl(href: string): PrContext | null {
  try {
    const url = new URL(href);
    const host = url.hostname.toLowerCase();
    if (host !== 'github.com' && !host.endsWith('.github.com') && !host.startsWith('github.')) {
      return null;
    }

    const segments = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    if (segments.length < 4 || segments[2].toLowerCase() !== 'pull') return null;

    const prId = Number.parseInt(segments[3], 10);
    if (!Number.isFinite(prId) || prId <= 0) return null;

    const owner = segments[0];
    const repo = segments[1];
    if (!owner || !repo) return null;

    const apiOrigin =
      host === 'github.com' ? 'https://api.github.com' : `${url.origin}/api/v3`;

    return {
      provider: 'github',
      origin: url.origin,
      org: owner,
      project: owner,
      repo,
      prId,
      apiBaseUrl: `${apiOrigin}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      prBaseUrl: `${url.origin}/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pull/${prId}`,
    };
  } catch {
    return null;
  }
}

export function parseGitLabMrUrl(href: string): PrContext | null {
  try {
    const url = new URL(href);
    const host = url.hostname.toLowerCase();
    const segments = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    const mrIdx = segments.findIndex((s) => s.toLowerCase() === 'merge_requests');
    if (mrIdx < 2 || mrIdx + 1 >= segments.length) return null;

    const hasGitLabDash = segments[mrIdx - 1] === '-';
    if (!hasGitLabDash && host !== 'gitlab.com' && !host.includes('gitlab')) return null;

    const prId = Number.parseInt(segments[mrIdx + 1], 10);
    if (!Number.isFinite(prId) || prId <= 0) return null;

    const projectSegments = hasGitLabDash
      ? segments.slice(0, mrIdx - 1)
      : segments.slice(0, mrIdx);
    if (projectSegments.length < 2) return null;

    const org = projectSegments[0];
    const repo = projectSegments[projectSegments.length - 1];
    const projectPath = projectSegments.join('/');
    const encodedPath = projectSegments.map(encodeURIComponent).join('/');

    return {
      provider: 'gitlab',
      origin: url.origin,
      org,
      project: projectPath,
      repo,
      prId,
      apiBaseUrl: `${url.origin}/api/v4/projects/${encodeURIComponent(projectPath)}`,
      prBaseUrl: `${url.origin}/${encodedPath}/-/merge_requests/${prId}`,
    };
  } catch {
    return null;
  }
}

export function parseBitbucketPrUrl(href: string): PrContext | null {
  try {
    const url = new URL(href);
    const host = url.hostname.toLowerCase();
    const segments = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);

    // Bitbucket Server / Data Center:
    // /projects/<PROJECT>/repos/<REPO>/pull-requests/<ID>
    // /users/<USER>/repos/<REPO>/pull-requests/<ID>
    if (
      segments.length >= 6 &&
      (segments[0].toLowerCase() === 'projects' || segments[0].toLowerCase() === 'users') &&
      segments[2].toLowerCase() === 'repos' &&
      segments[4].toLowerCase() === 'pull-requests'
    ) {
      const prId = Number.parseInt(segments[5], 10);
      if (!Number.isFinite(prId) || prId <= 0) return null;
      const isUserScope = segments[0].toLowerCase() === 'users';
      const projectKey = isUserScope ? `~${segments[1]}` : segments[1];
      const repo = segments[3];
      if (!segments[1] || !repo) return null;

      return {
        provider: 'bitbucket',
        origin: url.origin,
        org: segments[1],
        project: projectKey,
        repo,
        prId,
        apiBaseUrl: `${url.origin}/rest/api/1.0/projects/${encodeURIComponent(projectKey)}/repos/${encodeURIComponent(repo)}`,
        prBaseUrl: `${url.origin}/${segments[0]}/${encodeURIComponent(segments[1])}/repos/${encodeURIComponent(repo)}/pull-requests/${prId}`,
      };
    }

    // Bitbucket Cloud: https://bitbucket.org/<workspace>/<repo>/pull-requests/<id>
    if (host !== 'bitbucket.org' && !host.includes('bitbucket')) return null;
    if (segments.length < 4 || segments[2].toLowerCase() !== 'pull-requests') return null;

    const prId = Number.parseInt(segments[3], 10);
    if (!Number.isFinite(prId) || prId <= 0) return null;

    const workspace = segments[0];
    const repo = segments[1];
    if (!workspace || !repo) return null;

    return {
      provider: 'bitbucket',
      origin: url.origin,
      org: workspace,
      project: workspace,
      repo,
      prId,
      apiBaseUrl: `https://api.bitbucket.org/2.0/repositories/${encodeURIComponent(workspace)}/${encodeURIComponent(repo)}`,
      prBaseUrl: `${url.origin}/${encodeURIComponent(workspace)}/${encodeURIComponent(repo)}/pull-requests/${prId}`,
    };
  } catch {
    return null;
  }
}

export function parsePrUrl(href: string): PrContext | null {
  return (
    parseAdoPrUrl(href) ??
    parseGitHubPrUrl(href) ??
    parseGitLabMrUrl(href) ??
    parseBitbucketPrUrl(href)
  );
}

export function isSamePrContext(a: PrContext | null, b: PrContext | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.provider === b.provider && a.prBaseUrl === b.prBaseUrl;
}

interface NavigationApiLike extends EventTarget {
  addEventListener(type: 'navigatesuccess' | 'currententrychange', listener: () => void): void;
  removeEventListener(type: 'navigatesuccess' | 'currententrychange', listener: () => void): void;
}

export function useAdoPrContext(): PrContext | null {
  const [ctx, setCtx] = useState<PrContext | null>(() => parsePrUrl(window.location.href));

  useEffect(() => {
    let lastHref = window.location.href;
    const sync = () => {
      if (window.location.href === lastHref) return;
      lastHref = window.location.href;
      const next = parsePrUrl(lastHref);
      setCtx((prev) => (isSamePrContext(prev, next) ? prev : next));
    };

    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);

    // Perf regression note: use Chrome 120+ Navigation API instead of a 600ms setInterval
    // polling every browser tab. Falls back to polling only when Navigation API is unavailable.
    const nav = (window as unknown as { navigation?: NavigationApiLike }).navigation;
    let timer: number | undefined;
    if (nav && typeof nav.addEventListener === 'function') {
      nav.addEventListener('navigatesuccess', sync);
      nav.addEventListener('currententrychange', sync);
    } else {
      timer = window.setInterval(sync, 600);
    }

    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
      if (nav && typeof nav.removeEventListener === 'function') {
        nav.removeEventListener('navigatesuccess', sync);
        nav.removeEventListener('currententrychange', sync);
      }
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, []);

  return ctx;
}
