export interface TextSegment {
  text: string;
  isCode: boolean;
}

const BACKTICK_PATTERN = /`([^`]+)`/g;

export function isCodeSymbol(term: string): boolean {
  const t = term.trim();
  if (!t || /\s/.test(t)) return false;
  return (
    /^[a-z][a-z0-9]*[A-Z][A-Za-z0-9]*$/.test(t) ||
    /^[A-Z][a-z0-9]+[A-Z][A-Za-z0-9]*$/.test(t) ||
    /^[a-zA-Z0-9]+_[a-zA-Z0-9_]+$/.test(t) ||
    /^[a-z]{2,}-[a-z]{2,}(?:-[a-z0-9]+)*$/.test(t) ||
    t.includes('/') ||
    t.includes('.')
  );
}

/**
 * Only renders explicit backtick-wrapped spans (`symbol`) as inline code so prose stays clean and readable.
 */
export function tokenizeInlineCode(text: string): TextSegment[] {
  if (!text) return [];
  const segments: TextSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(BACKTICK_PATTERN)) {
    const start = match.index ?? 0;
    const inner = match[1];
    if (start > lastIndex) {
      segments.push({ text: text.slice(lastIndex, start), isCode: false });
    }
    if (inner) {
      segments.push({ text: inner, isCode: true });
    }
    lastIndex = start + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), isCode: false });
  }

  return segments;
}
