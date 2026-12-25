const MAX_LINE_LENGTH = 240;

const IGNORED_EXTENSIONS = [
  '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.webp',
  '.woff', '.woff2', '.ttf', '.eot', '.pdf', '.zip', '.lock',
];

export function isBinaryOrLockFile(path: string): boolean {
  const lower = path.toLowerCase();
  if (lower.endsWith('package-lock.json') || lower.endsWith('pnpm-lock.yaml') || lower.endsWith('yarn.lock')) {
    return true;
  }
  return IGNORED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function truncateLine(line: string): string {
  const trimmed = line.replace(/\r$/, '');
  return trimmed.length > MAX_LINE_LENGTH ? `${trimmed.slice(0, MAX_LINE_LENGTH)}…` : trimmed;
}

/**
 * Extracts changed lines (+/-) between old and new text.
 * Pass `maxLines <= 0` for unlimited (default).
 */
export function extractKeyChangedLines(
  oldText: string,
  newText: string,
  maxLines = 0,
): string[] {
  const oldLines = oldText ? oldText.split('\n') : [];
  const newLines = newText ? newText.split('\n') : [];

  const oldSet = new Set(oldLines.map((l) => l.trim()).filter(Boolean));
  const newSet = new Set(newLines.map((l) => l.trim()).filter(Boolean));

  const unlimited = maxLines <= 0;
  const addCap = unlimited ? Number.POSITIVE_INFINITY : Math.ceil(maxLines * 0.7);
  const totalCap = unlimited ? Number.POSITIVE_INFINITY : maxLines;

  const out: string[] = [];

  for (const line of newLines) {
    const trimmed = line.trim();
    if (!trimmed || oldSet.has(trimmed)) continue;
    out.push(`+ ${truncateLine(line)}`);
    if (out.length >= addCap) break;
  }

  for (const line of oldLines) {
    const trimmed = line.trim();
    if (!trimmed || newSet.has(trimmed)) continue;
    out.push(`- ${truncateLine(line)}`);
    if (out.length >= totalCap) break;
  }

  return out;
}
