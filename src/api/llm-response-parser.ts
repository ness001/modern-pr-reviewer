import type { ConceptItem } from '../features/learn-more/types/learn-more';
import { normalizeConcepts } from '../features/learn-more/utils/concepts-extractor';

export interface RawChapterItem {
  title?: string;
  summary?: string;
  files?: string[];
  keyFiles?: string[];
}

export function stripMarkdownCodeFence(content: string): string {
  return content.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
}

export function parseChaptersResponse(content: string): RawChapterItem[] {
  const cleaned = stripMarkdownCodeFence(content);
  const parsed = JSON.parse(cleaned) as { chapters?: unknown };
  if (!Array.isArray(parsed.chapters)) {
    throw new Error('Model response did not contain a chapters array.');
  }
  return parsed.chapters as RawChapterItem[];
}

export function parseConceptsResponse(content: string, fallbackText: string): ConceptItem[] {
  const cleaned = stripMarkdownCodeFence(content);
  const parsed = JSON.parse(cleaned) as { concepts?: unknown };
  return normalizeConcepts(parsed.concepts, fallbackText);
}
