import type { ConceptItem } from '../types/learn-more';

const STOP_TERMS = new Set([
  'The', 'This', 'That', 'With', 'From', 'Into', 'About', 'After', 'Before',
  'True', 'False', 'Null', 'Undefined', 'Return', 'Const', 'Async', 'Await',
  'Function', 'Export', 'Import', 'Default', 'Class', 'Interface', 'Type',
  'String', 'Number', 'Boolean', 'Object', 'Array', 'Promise', 'Error',
  'Files', 'Changes', 'Pull', 'Request', 'Overview', 'Commits', 'Updates',
]);

function normalizeText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function extractLocalConcepts(pageText: string, maxItems = 12): ConceptItem[] {
  const cleaned = pageText.slice(0, 24_000);
  const counts = new Map<string, { term: string; count: number; snippet: string; category: string }>();

  const register = (rawTerm: string, category: string, index: number) => {
    const term = rawTerm.trim();
    if (term.length < 3 || term.length > 48) return;
    if (STOP_TERMS.has(term)) return;
    if (/^\d+$/.test(term)) return;

    const key = term.toLowerCase();
    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
      return;
    }

    const start = Math.max(0, index - 60);
    const end = Math.min(cleaned.length, index + term.length + 110);
    const snippet = normalizeText(cleaned.slice(start, end));
    counts.set(key, { term, count: 1, snippet, category });
  };

  // PascalCase / camelCase identifiers (e.g., PrChaptersDrawer, ServiceWorker, OAuth2Token)
  const identRegex = /\b([A-Z][a-z0-9]+[A-Z][A-Za-z0-9]*|[a-z]+[A-Z][A-Za-z0-9]{2,})\b/g;
  for (const match of cleaned.matchAll(identRegex)) {
    register(match[1], 'Identifier', match.index ?? 0);
  }

  // Acronyms (e.g., API, JWT, OIDC, RBAC, CORS, DOM, AST)
  const acronymRegex = /\b([A-Z]{2,6}\d?)\b/g;
  for (const match of cleaned.matchAll(acronymRegex)) {
    register(match[1], 'Acronym', match.index ?? 0);
  }

  // Hyphenated technical terms (e.g., shadow-dom, service-worker, rate-limit)
  const hyphenRegex = /\b([a-z]{3,}-[a-z]{3,}(?:-[a-z]{2,})?)\b/g;
  for (const match of cleaned.matchAll(hyphenRegex)) {
    register(match[1], 'Term', match.index ?? 0);
  }

  const ranked = Array.from(counts.values())
    .sort((a, b) => b.count - a.count || a.term.localeCompare(b.term))
    .slice(0, maxItems);

  return ranked.map((item) => ({
    term: item.term,
    category: item.category,
    summary: item.snippet
      ? `Appears ${item.count}x on this page — "${item.snippet.slice(0, 140)}${item.snippet.length > 140 ? '…' : ''}"`
      : `Appears ${item.count}x on this page.`,
  }));
}

export function normalizeConcepts(raw: unknown, fallbackText: string): ConceptItem[] {
  if (!Array.isArray(raw)) return extractLocalConcepts(fallbackText);
  const seen = new Set<string>();
  const valid: ConceptItem[] = [];

  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as { term?: unknown; summary?: unknown; category?: unknown };
    const term = String(item.term ?? '').trim();
    const summary = String(item.summary ?? '').trim();
    const category = String(item.category ?? '').trim();
    if (!term || !summary) continue;
    const key = term.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    valid.push({
      term: term.slice(0, 80),
      summary: summary.slice(0, 260),
      ...(category ? { category: category.slice(0, 32) } : {}),
    });
    if (valid.length >= 16) break;
  }

  return valid.length > 0 ? valid : extractLocalConcepts(fallbackText);
}

export interface ConceptGroup {
  group: string;
  items: ConceptItem[];
}

export function groupConceptsByCategory(concepts: ConceptItem[]): ConceptGroup[] {
  const map = new Map<string, ConceptItem[]>();
  for (const item of concepts) {
    const group = item.category?.trim() || 'General';
    const list = map.get(group) ?? [];
    list.push(item);
    map.set(group, list);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([group, items]) => ({ group, items }));
}

export function collectVisiblePageText(doc: Document, maxChars = 12_000): string {
  const root =
    doc.querySelector('main, article, [role="main"], .repos-pr-details-page, #repo-content-pjax-container') ??
    doc.body;
  const raw = root?.textContent ?? '';
  const compact = raw.replace(/\s+/g, ' ').trim();
  return compact.length > maxChars ? compact.slice(0, maxChars) : compact;
}
