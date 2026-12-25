export type ChangeKind = 'add' | 'edit' | 'delete' | 'rename';

export type CompareMode = 'full' | 'incremental';

export type DrawerTab = 'full' | 'incremental' | 'concepts';

export type PrProvider = 'ado' | 'github' | 'gitlab' | 'bitbucket';

export interface PrContext {
  provider: PrProvider;
  origin: string;
  org: string;
  project: string;
  repo: string;
  prId: number;
  apiBaseUrl: string;
  prBaseUrl: string;
}

/** @deprecated Alias kept for existing callers */
export type AdoPrContext = PrContext;

export interface AdoIteration {
  id: number;
  createdDate?: string;
  sourceRefCommit?: { commitId: string };
  targetRefCommit?: { commitId: string };
}

export interface PrFileChange {
  path: string;
  changeType: ChangeKind;
  originalPath?: string;
  keyLines: string[];
}

export interface PrChapter {
  id: string;
  title: string;
  summary: string;
  files: string[];
  keyFiles?: string[];
}

export interface ExplainFileRequest {
  path: string;
  changeType: ChangeKind;
  keyLines: string[];
  chapterTitle: string;
  chapterSummary: string;
  repo: string;
  prId: number;
}

export interface CachedChapterResult {
  repo: string;
  prId: number;
  iterationId: number;
  compareMode: CompareMode;
  baseIterationId: number | null;
  chapters: PrChapter[];
  changes: PrFileChange[];
  generatedAt: number;
}

export type UiLanguage = 'en' | 'zh';

export type ReasoningEffort = 'default' | 'low' | 'medium' | 'high';

export interface DiffLimits {
  /** 0 means unlimited */
  maxDiffFiles: number;
  /** 0 means unlimited */
  maxDiffLinesPerFile: number;
}

export interface ExtensionSettings {
  endpoint: string;
  apiKey: string;
  model: string;
  reasoningEffort: ReasoningEffort;
  language: UiLanguage;
  /** 0 means unlimited */
  maxDiffFiles: number;
  /** 0 means unlimited */
  maxDiffLinesPerFile: number;
  /** Model API request timeout in seconds */
  timeoutSeconds: number;
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  endpoint: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-4o-mini',
  reasoningEffort: 'default',
  language: 'en',
  maxDiffFiles: 0,
  maxDiffLinesPerFile: 0,
  timeoutSeconds: 60,
};
