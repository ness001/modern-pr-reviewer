import type { UiLanguage } from '../types/pr-chapters';

export interface UiStrings {
  drawerToggle: string;
  chaptersTitle: (prId: number) => string;
  loadingIter: string;
  iterLabel: (id: number) => string;
  cachedTag: string;
  refreshTitle: string;
  settingsTitle: string;
  collapseTitle: string;
  tabAllChanges: string;
  tabSinceIter: (baseId: number) => string;
  tabNewOnly: string;
  tabConcepts: (count: number) => string;
  loadingChapters: string;
  emptyChanges: string;
  loadingConcepts: string;
  emptyConcepts: string;
  copyPrompt: string;
  copied: string;
  copiedPrompt: string;
  comment: string;
  explain: string;
  explainOnPage: string;
  explaining: string;
  learnMoreTitle: string;
  repoUrlLabel: string;
  branchLabel: string;
  questionLabel: string;
  explanationLabel: string;
  clipboardError: string;
  keyFileTitle: string;
  explainFileTitle: string;
  hideFileExplainTitle: string;
  loadingFileExplain: string;
  jumpToSymbolTitle: string;
  // Options page
  optionsHeading: string;
  optionsIntro: string;
  languageLabel: string;
  baseUrlLabel: string;
  apiKeyLabel: string;
  modelLabel: string;
  loadModels: string;
  loadingModels: string;
  customModel: string;
  useModelList: string;
  reasoningEffortLabel: string;
  reasoningEffortDefault: string;
  reasoningEffortLow: string;
  reasoningEffortMedium: string;
  reasoningEffortHigh: string;
  maxDiffFilesLabel: string;
  maxDiffLinesLabel: string;
  timeoutSecondsLabel: string;
  unlimitedPlaceholder: string;
  save: string;
  saved: string;
}

const EN: UiStrings = {
  drawerToggle: 'Chapters',
  chaptersTitle: (prId) => `PR #${prId} Chapters`,
  loadingIter: 'Loading iter…',
  iterLabel: (id) => `Iter ${id}`,
  cachedTag: 'cached',
  refreshTitle: 'Regenerate (bypass cache)',
  settingsTitle: 'Open settings',
  collapseTitle: 'Collapse drawer',
  tabAllChanges: 'All changes',
  tabSinceIter: (baseId) => `Since #${baseId}`,
  tabNewOnly: 'New only',
  tabConcepts: (count) => (count > 0 ? `Concepts (${count})` : 'Concepts'),
  loadingChapters: 'Loading PR changes and chapters…',
  emptyChanges: 'No file changes in this iteration scope.',
  loadingConcepts: 'Extracting core features, algorithms & concepts…',
  emptyConcepts: 'No distinct core features or concepts detected yet.',
  copyPrompt: 'Copy prompt',
  copied: 'Copied',
  copiedPrompt: 'Copied prompt',
  comment: 'Comment',
  explain: 'Explain',
  explainOnPage: 'Explain on page',
  explaining: 'Explaining…',
  learnMoreTitle: 'Learn More',
  repoUrlLabel: 'Repo URL',
  branchLabel: 'Branch',
  questionLabel: 'Question',
  explanationLabel: 'Explanation',
  clipboardError: 'Clipboard write failed. Check browser clipboard permission.',
  keyFileTitle: 'Key file to read first',
  explainFileTitle: 'Explain this file',
  hideFileExplainTitle: 'Hide file explanation',
  loadingFileExplain: 'Explaining file changes…',
  jumpToSymbolTitle: 'Jump to symbol in diff',
  optionsHeading: 'Modern PR Reviewer Settings',
  optionsIntro:
    'Configure an OpenAI-compatible provider and load its models for PR chapters, concept extraction, and explanations.',
  languageLabel: 'Language / 语言',
  baseUrlLabel: 'Base URL (or full /chat/completions URL)',
  apiKeyLabel: 'API Key (stored locally in chrome.storage.local)',
  modelLabel: 'Model',
  loadModels: 'Load models',
  loadingModels: 'Loading…',
  customModel: 'Custom',
  useModelList: 'Pick from list',
  reasoningEffortLabel: 'Reasoning effort',
  reasoningEffortDefault: 'Default (provider)',
  reasoningEffortLow: 'Low',
  reasoningEffortMedium: 'Medium',
  reasoningEffortHigh: 'High',
  maxDiffFilesLabel: 'Max diff files (0 = unlimited)',
  maxDiffLinesLabel: 'Max diff lines per file (0 = unlimited)',
  timeoutSecondsLabel: 'Request timeout (seconds, 10–600)',
  unlimitedPlaceholder: '0 (unlimited)',
  save: 'Save',
  saved: 'Saved.',
};

const ZH: UiStrings = {
  drawerToggle: '章节',
  chaptersTitle: (prId) => `PR #${prId} 章节`,
  loadingIter: '加载迭代…',
  iterLabel: (id) => `迭代 ${id}`,
  cachedTag: '已缓存',
  refreshTitle: '重新生成（跳过缓存）',
  settingsTitle: '打开设置',
  collapseTitle: '收起侧边栏',
  tabAllChanges: '全部变更',
  tabSinceIter: (baseId) => `自 #${baseId} 起`,
  tabNewOnly: '仅新增',
  tabConcepts: (count) => (count > 0 ? `概念 (${count})` : '概念'),
  loadingChapters: '正在加载 PR 变更与章节…',
  emptyChanges: '当前迭代范围内没有文件变更。',
  loadingConcepts: '正在提取本 PR 的核心功能、算法与概念…',
  emptyConcepts: '暂未识别到明显的核心功能或概念。',
  copyPrompt: '复制 Prompt',
  copied: '已复制',
  copiedPrompt: '已复制 Prompt',
  comment: '评论',
  explain: '解释',
  explainOnPage: '页内解释',
  explaining: '解释中…',
  learnMoreTitle: '深入了解',
  repoUrlLabel: '仓库 URL',
  branchLabel: '分支',
  questionLabel: '问题',
  explanationLabel: '解释',
  clipboardError: '写入剪贴板失败，请检查浏览器剪贴板权限。',
  keyFileTitle: '建议优先阅读的核心文件',
  explainFileTitle: '介绍该文件变更',
  hideFileExplainTitle: '收起文件介绍',
  loadingFileExplain: '正在生成该文件导读…',
  jumpToSymbolTitle: '跳转到 diff 中的符号',
  optionsHeading: 'Modern PR Reviewer 设置',
  optionsIntro:
    '配置 OpenAI 兼容模型接口以启用 AI 章节、概念提取与划词解释。',
  languageLabel: '语言 / Language',
  baseUrlLabel: 'Base URL（或完整的 /chat/completions 地址）',
  apiKeyLabel: 'API Key（仅保存在本地 chrome.storage.local）',
  modelLabel: '模型',
  loadModels: '加载模型列表',
  loadingModels: '加载中…',
  customModel: '手动输入',
  useModelList: '从列表选择',
  reasoningEffortLabel: '推理强度 (Reasoning effort)',
  reasoningEffortDefault: '默认（由服务端决定）',
  reasoningEffortLow: '低 (Low)',
  reasoningEffortMedium: '中 (Medium)',
  reasoningEffortHigh: '高 (High)',
  maxDiffFilesLabel: '最大分析文件数（0 = 无限制）',
  maxDiffLinesLabel: '单文件最大 Diff 行数（0 = 无限制）',
  timeoutSecondsLabel: '模型请求超时（秒，10–600）',
  unlimitedPlaceholder: '0（无限制）',
  save: '保存',
  saved: '已保存。',
};

export function getUiStrings(language: UiLanguage): UiStrings {
  return language === 'zh' ? ZH : EN;
}
