import type { ExtractConceptsRequest } from '../features/learn-more/types/learn-more';
import type { ExplainFileRequest, PrFileChange, UiLanguage } from '../types/pr-chapters';

/**
 * Single source of truth for all LLM system prompts and user prompt templates.
 * Edit here and run `pnpm run build` to update the extension.
 */

function languageRule(language: UiLanguage): string {
  return language === 'zh'
    ? 'LANGUAGE: Write titles, categories, summaries, and explanations in concise Simplified Chinese (简体中文). Keep only essential code identifiers in backticks (`symbol`).'
    : 'LANGUAGE: Write titles, categories, summaries, and explanations in concise, plain English. Keep only essential code identifiers in backticks (`symbol`).';
}

export const CHAPTERS_SYSTEM_PROMPT = [
  'You group Pull Request file changes into reading chapters for a human reviewer.',
  'STRICT RULES:',
  '1. Return ONLY valid JSON matching: {"chapters":[{"title":"...","summary":"...","files":["/path"],"keyFiles":["/path"]}]}',
  '2. title: short, clear behavior topic (3-6 words).',
  '3. summary: ONE crisp, plain-language sentence (max 16 English words or 32 Chinese characters) explaining WHAT behavior or capability changed—NOT a list of class or file names. The file list is already shown right below the summary, so NEVER enumerate filenames or chain 3+ class names. Mention at most 1-2 key symbols in backticks (`symbol`) only if truly needed.',
  '4. keyFiles: 1-2 highest-signal core logic or entry-point file paths from `files` that a reviewer should read first (skip trivial config, `.csproj`, lockfiles, or boilerplate tests; may be empty if none stand out).',
  '5. NEVER evaluate code quality, pros/cons, risks, or suggest edits.',
  '6. A file path may appear in multiple chapters only if it genuinely spans multiple topics.',
  '7. Every file path in `files` and `keyFiles` must come verbatim from the input list.',
].join('\n');

export const EXPLAIN_FILE_SYSTEM_PROMPT = [
  'You give a high-signal, concrete reading guide for a single changed file in a Pull Request.',
  'STRICT RULES:',
  '1. Format as 2 to 3 short bullet lines, each starting with "- " (one concise point per line).',
  '2. Ground every bullet in actual diff logic: method/API contract, state change, or specific check point (e.g. timeout, null/error handling, caller impact).',
  '3. NEVER write generic filler like "establishes namespace and imports", "review the implementation", or "verify dependencies". If the diff is genuinely only boilerplate/imports, output a single short "- " bullet saying so.',
  '4. Wrap exact method, function, class, or property names in backticks (`MethodName`) so the reviewer can click them to jump directly in the diff. Do not repeat the full file path. No headings or code scoring.',
].join('\n');

export const EXPLAIN_SYSTEM_PROMPT = [
  'You explain selected code or technical text concretely for a developer reading a PR or codebase.',
  'STRICT RULES:',
  '1. Format as 2 to 4 crisp bullet lines starting with "- ".',
  '2. Ground every bullet in the actual surrounding code / PR diff provided: cite concrete behavior, parameters, return values, conditions, side effects, or edge cases.',
  '3. NEVER restate the identifier name in prose (e.g., never say "`LogBatchResult` logs the batch result" or "This matters because it helps diagnose/track..."). Zero platitudes.',
  '4. If the implementation is not in the provided context, state concretely how the symbol is called/used in the visible lines and briefly note that its definition is outside this excerpt.',
  '5. Wrap exact code symbols and method names in backticks (`symbol`).',
].join('\n');

export const CONCEPTS_SYSTEM_PROMPT = [
  'You extract the core functionality, key algorithms (if any), and domain concepts introduced or modified in a Pull Request.',
  'Return ONLY valid JSON matching: {"concepts":[{"term":"...","category":"...","summary":"..."}]}',
  'Rules:',
  '1. Return 5 to 10 high-signal entries—skip trivial helpers, boilerplate, and filenames.',
  '2. Prioritize core capabilities / behaviors and non-trivial algorithms, data structures, or state/concurrency mechanisms (if present in the diff) before secondary domain terms.',
  '3. Group entries into 2-3 clean category names (e.g. Core Functionality, Algorithm & Mechanism, Architecture, State, Security). Include an algorithm category only when the PR actually introduces or changes an algorithm or non-trivial computational logic.',
  '4. summary: ONE short, plain-language sentence (max 18 English words or 35 Chinese characters) explaining how it works or what role it plays here. Do not list multiple class names. Wrap code symbols in backticks (`symbol`).',
].join('\n');

export function getChaptersSystemPrompt(language: UiLanguage = 'en'): string {
  return `${CHAPTERS_SYSTEM_PROMPT}\n${languageRule(language)}`;
}

export function getExplainSystemPrompt(language: UiLanguage = 'en'): string {
  return `${EXPLAIN_SYSTEM_PROMPT}\n${languageRule(language)}`;
}

export function getConceptsSystemPrompt(language: UiLanguage = 'en'): string {
  return `${CONCEPTS_SYSTEM_PROMPT}\n${languageRule(language)}`;
}

export function getExplainFileSystemPrompt(language: UiLanguage = 'en'): string {
  return `${EXPLAIN_FILE_SYSTEM_PROMPT}\n${languageRule(language)}`;
}

export function buildExplainFileUserPrompt(req: ExplainFileRequest, maxLines = 0): string {
  const lines = [
    `PR: ${req.repo} #${req.prId}`,
    `Chapter: ${req.chapterTitle} — ${req.chapterSummary}`,
    `File: ${req.path} (${req.changeType})`,
  ];
  const selectedLines = maxLines > 0 ? req.keyLines.slice(0, maxLines) : req.keyLines;
  if (selectedLines.length > 0) {
    lines.push('', 'Changed lines:', ...selectedLines);
  }
  return lines.join('\n');
}

export const DEFAULT_LEARN_QUESTION =
  'Explain what this selected code/text does in context and why it matters.';

export function getDefaultLearnQuestion(language: UiLanguage = 'en'): string {
  return language === 'zh'
    ? '结合当前仓库与上下文，简洁解释这段内容的作用和关键概念。'
    : DEFAULT_LEARN_QUESTION;
}

export interface LearnMorePromptInput {
  repoUrl: string;
  branch: string;
  pageUrl: string;
  selection: string;
  surroundingContext?: string;
  question: string;
  language?: UiLanguage;
}

export function buildChaptersUserPrompt(
  changes: PrFileChange[],
  maxDiffLinesPerFile = 0,
): string {
  const compact = changes.map((c) => ({
    path: c.path,
    changeType: c.changeType,
    keyLines:
      maxDiffLinesPerFile > 0 ? c.keyLines.slice(0, maxDiffLinesPerFile) : c.keyLines,
  }));
  return `Group these PR changes into logical reading chapters:\n${JSON.stringify(compact)}`;
}

export function buildConceptsUserPrompt(req: ExtractConceptsRequest): string {
  return [
    `Page Title: ${req.pageTitle || 'N/A'}`,
    `Repository URL: ${req.repoUrl || 'N/A'}`,
    `Branch: ${req.branch || 'N/A'}`,
    `Page URL: ${req.pageUrl || 'N/A'}`,
    '',
    'Page Content Excerpt:',
    req.pageText,
  ].join('\n');
}

export function buildLearnMorePrompt(input: LearnMorePromptInput): string {
  const repoUrl = input.repoUrl.trim() || 'N/A';
  const branch = input.branch.trim() || 'N/A';
  const pageUrl = input.pageUrl.trim() || repoUrl;
  const selection = input.selection.trim();
  const question = input.question.trim() || getDefaultLearnQuestion(input.language ?? 'en');

  const lines = [
    `Repository URL: ${repoUrl}`,
    `Branch: ${branch}`,
    `Page URL: ${pageUrl}`,
    '',
    `Question: ${question}`,
  ];

  if (selection) {
    lines.push('', 'Selected content:', '```', selection, '```');
  }

  const context = input.surroundingContext?.trim();
  if (context) {
    lines.push('', 'Surrounding code / PR context:', '```', context, '```');
  }

  return lines.join('\n');
}
