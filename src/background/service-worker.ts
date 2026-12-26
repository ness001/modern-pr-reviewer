import {
  type ExplainFileRequest,
  type ExtensionSettings,
  type PrFileChange,
} from '../types/pr-chapters';
import { parseChaptersResponse, parseConceptsResponse } from '../api/llm-response-parser';
import { fetchOpenAiModels, resolveChatCompletionsUrl } from '../api/openai-provider';
import { loadSettings } from '../config/settings';
import {
  buildChaptersUserPrompt,
  buildConceptsUserPrompt,
  buildExplainFileUserPrompt,
  buildLearnMorePrompt,
  getChaptersSystemPrompt,
  getConceptsSystemPrompt,
  getExplainFileSystemPrompt,
  getExplainSystemPrompt,
} from '../config/prompts';
import type {
  ConceptItem,
  ExplainSelectionRequest,
  ExtractConceptsRequest,
} from '../features/learn-more/types/learn-more';

declare const __MPR_DEV__: boolean;

async function postChatCompletion(
  settings: ExtensionSettings,
  systemPrompt: string,
  userPrompt: string,
  jsonMode: boolean,
): Promise<string> {
  const url = resolveChatCompletionsUrl(settings.endpoint);
  if (!url) throw new Error('OpenAI endpoint is empty.');
  const timeoutMs = settings.timeoutSeconds * 1000;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(settings.apiKey ? { Authorization: `Bearer ${settings.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: settings.model,
        ...(settings.reasoningEffort !== 'default'
          ? { reasoning_effort: settings.reasoningEffort }
          : { temperature: jsonMode ? 0.1 : 0.2 }),
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(`Model API timed out after ${settings.timeoutSeconds}s.`);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Model API ${res.status}: ${body.slice(0, 200)}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return json.choices?.[0]?.message?.content ?? '';
}

async function callOpenAiChapters(settings: ExtensionSettings, changes: PrFileChange[]) {
  const content = await postChatCompletion(
    settings,
    getChaptersSystemPrompt(settings.language),
    buildChaptersUserPrompt(changes, settings.maxDiffLinesPerFile),
    true,
  );
  return parseChaptersResponse(content);
}

async function callOpenAiExplain(
  settings: ExtensionSettings,
  req: ExplainSelectionRequest,
): Promise<string> {
  const prompt = buildLearnMorePrompt({
    repoUrl: req.repoUrl,
    branch: req.branch,
    pageUrl: req.pageUrl,
    selection: req.selection,
    surroundingContext: req.surroundingContext,
    question: req.question,
    language: settings.language,
  });
  const content = await postChatCompletion(
    settings,
    getExplainSystemPrompt(settings.language),
    prompt,
    false,
  );
  const answer = content.trim();
  if (!answer) throw new Error('Model returned an empty explanation.');
  return answer;
}

async function callOpenAiConcepts(
  settings: ExtensionSettings,
  req: ExtractConceptsRequest,
): Promise<ConceptItem[]> {
  const content = await postChatCompletion(
    settings,
    getConceptsSystemPrompt(settings.language),
    buildConceptsUserPrompt(req),
    true,
  );
  return parseConceptsResponse(content, req.pageText);
}

chrome.action.onClicked.addListener(() => {
  chrome.runtime.openOptionsPage();
});

const RELOAD_FLAG_KEY = 'mpr:justReloaded';
const LAST_BUILD_ID_KEY = 'mpr:lastBuildId';
const RELOAD_ALARM_NAME = 'mpr:checkRebuild';

async function readBuildId(): Promise<string | null> {
  try {
    const res = await fetch(chrome.runtime.getURL('build-id.txt'), { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.text()).trim();
  } catch {
    return null;
  }
}

async function refreshAdoPrTabsIfReloaded(): Promise<void> {
  try {
    const data = await chrome.storage.session.get(RELOAD_FLAG_KEY);
    if (!data[RELOAD_FLAG_KEY]) return;
    await chrome.storage.session.remove(RELOAD_FLAG_KEY);
    const tabs = await chrome.tabs.query({
      url: [
        'https://dev.azure.com/*/_git/*/pullrequest/*',
        'https://*.visualstudio.com/*/_git/*/pullrequest/*',
        'https://github.com/*/*/pull/*',
        'https://gitlab.com/*/-/merge_requests/*',
        'https://bitbucket.org/*/*/pull-requests/*',
      ],
    });
    for (const tab of tabs) {
      if (tab.id) void chrome.tabs.reload(tab.id);
    }
  } catch {
    // Ignore if session storage or tab reload is unavailable.
  }
}

async function checkForRebuild(): Promise<void> {
  const current = await readBuildId();
  if (!current) return;
  const stored = await chrome.storage.local.get(LAST_BUILD_ID_KEY);
  const previous = stored[LAST_BUILD_ID_KEY] as string | undefined;
  if (!previous) {
    await chrome.storage.local.set({ [LAST_BUILD_ID_KEY]: current });
    return;
  }
  if (current !== previous) {
    await chrome.storage.local.set({ [LAST_BUILD_ID_KEY]: current });
    try {
      await chrome.storage.session.set({ [RELOAD_FLAG_KEY]: true });
    } catch {
      // Proceed with reload even if session flag fails.
    }
    chrome.runtime.reload();
  }
}

// Perf regression note: rebuild polling previously ran every 1.5s + 30s alarm unconditionally,
// keeping the MV3 service worker awake in production. Now gated to `--dev` builds only.
if (typeof __MPR_DEV__ !== 'undefined' && __MPR_DEV__) {
  void refreshAdoPrTabsIfReloaded();
  void checkForRebuild();
  chrome.alarms.create(RELOAD_ALARM_NAME, { periodInMinutes: 0.5 });
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === RELOAD_ALARM_NAME) void checkForRebuild();
  });
  setInterval(() => {
    void checkForRebuild();
  }, 1500);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'OPEN_OPTIONS') {
    void chrome.runtime.openOptionsPage();
    sendResponse({ ok: true });
    return false;
  }

  if (message?.type === 'LIST_MODELS') {
    (async () => {
      try {
        const endpoint = String(message.payload?.endpoint ?? '');
        const apiKey = String(message.payload?.apiKey ?? '');
        const models = await fetchOpenAiModels(endpoint, apiKey);
        sendResponse({ ok: true, models });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    })();
    return true;
  }

  if (message?.type === 'GENERATE_CHAPTERS') {
    (async () => {
      try {
        const changes = (message.payload?.changes ?? []) as PrFileChange[];
        const settings = await loadSettings();
        const chapters = await callOpenAiChapters(settings, changes);
        sendResponse({ ok: true, chapters });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    })();
    return true;
  }

  if (message?.type === 'EXPLAIN_SELECTION') {
    (async () => {
      try {
        const payload = (message.payload ?? {}) as ExplainSelectionRequest;
        const settings = await loadSettings();
        const answer = await callOpenAiExplain(settings, payload);
        sendResponse({ ok: true, answer });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    })();
    return true;
  }

  if (message?.type === 'EXTRACT_CONCEPTS') {
    (async () => {
      try {
        const payload = (message.payload ?? {}) as ExtractConceptsRequest;
        const settings = await loadSettings();
        const concepts = await callOpenAiConcepts(settings, payload);
        sendResponse({ ok: true, concepts });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    })();
    return true;
  }

  if (message?.type === 'EXPLAIN_FILE') {
    (async () => {
      try {
        const payload = (message.payload ?? {}) as ExplainFileRequest;
        const settings = await loadSettings();
        const content = await postChatCompletion(
          settings,
          getExplainFileSystemPrompt(settings.language),
          buildExplainFileUserPrompt(payload, settings.maxDiffLinesPerFile),
          false,
        );
        const explanation = content.trim();
        if (!explanation) throw new Error('Model returned an empty file explanation.');
        sendResponse({ ok: true, explanation });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    })();
    return true;
  }

  if (message?.type === 'JUMP_MONACO_SYMBOL') {
    (async () => {
      try {
        const tabId = _sender.tab?.id;
        const term = String(message.payload?.term ?? '').trim();
        if (!tabId || !term) {
          sendResponse({ ok: false, found: false });
          return;
        }
        const results = await chrome.scripting.executeScript({
          target: { tabId },
          world: 'MAIN',
          args: [term],
          func: (searchTerm: string): boolean => {
            type MonacoMatch = {
              range: {
                startLineNumber: number;
                startColumn: number;
                endLineNumber: number;
                endColumn: number;
              };
            };
            type MonacoModel = {
              getLineContent?: (line: number) => string;
              findMatches?: (
                searchString: string,
                searchOnlyEditableRange: boolean,
                isRegex: boolean,
                matchCase: boolean,
                wordSeparators: string | null,
                captureMatches: boolean,
              ) => MonacoMatch[];
            };
            type MonacoEditor = {
              getModel?: () => MonacoModel | null;
              getDomNode?: () => HTMLElement | null;
              revealLineInCenter?: (line: number) => void;
              setSelection?: (range: MonacoMatch['range']) => void;
              focus?: () => void;
              getModifiedEditor?: () => MonacoEditor | null;
            };
            type MonacoApi = {
              editor?: {
                getEditors?: () => MonacoEditor[];
                getDiffEditors?: () => Array<{ getModifiedEditor?: () => MonacoEditor | null }>;
              };
            };

            const editors: MonacoEditor[] = [];
            const pushEditor = (ed: MonacoEditor | null | undefined) => {
              if (!ed || editors.includes(ed)) return;
              if (typeof ed.revealLineInCenter === 'function' && typeof ed.getModel === 'function') {
                editors.push(ed);
              }
            };

            // 1. Standard Monaco API (when available)
            const win = window as unknown as {
              monaco?: MonacoApi;
              require?: (id: string) => MonacoApi | undefined;
            };
            let api: MonacoApi | undefined = win.monaco;
            if (!api?.editor && typeof win.require === 'function') {
              try {
                api = win.require('vs/editor/editor.api');
              } catch {
                // AMD module may not be exposed.
              }
            }
            for (const de of api?.editor?.getDiffEditors?.() ?? []) {
              pushEditor(de.getModifiedEditor?.());
            }
            for (const ed of api?.editor?.getEditors?.() ?? []) {
              pushEditor(ed);
            }

            // 2. React Fiber lookup (Azure DevOps uses older Monaco without getEditors/getDiffEditors)
            if (editors.length === 0) {
              const roots = Array.from(
                document.querySelectorAll('.monaco-diff-editor, .monaco-editor:not(.rename-box)'),
              );
              for (const root of roots) {
                let cur: HTMLElement | null = root as HTMLElement;
                for (let depth = 0; cur && depth < 12; depth += 1, cur = cur.parentElement) {
                  const rKey = Object.keys(cur).find(
                    (k) => k.startsWith('__reactFiber') || k.startsWith('__reactInternalInstance'),
                  );
                  if (!rKey) continue;
                  let fiber = (cur as unknown as Record<string, unknown>)[rKey] as
                    | { stateNode?: Record<string, unknown>; return?: unknown }
                    | undefined;
                  for (let f = 0; fiber && f < 20; f += 1) {
                    const sn = fiber.stateNode;
                    if (sn && typeof sn === 'object') {
                      for (const k of Object.keys(sn)) {
                        const v = sn[k] as MonacoEditor | undefined;
                        if (!v || typeof v !== 'object') continue;
                        if (typeof v.getModifiedEditor === 'function') {
                          pushEditor(v.getModifiedEditor());
                        } else {
                          pushEditor(v);
                        }
                      }
                    }
                    fiber = fiber.return as typeof fiber;
                  }
                }
              }
            }

            if (editors.length === 0) return false;

            const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const declRe = new RegExp(
              `\\b(?:public|private|protected|internal|static|async|virtual|override|readonly|function|def|fn|func|class|interface|struct|record|enum|type|const|let|var)\\b[^;]*\\b${escaped}\\b`,
            );
            const callRe = new RegExp(`\\b${escaped}\\s*(?:<[^>]+>)?\\s*\\(`);
            const assignRe = new RegExp(`\\b${escaped}\\s*(?:=|:|\\{)`);
            const wordSep = '`~!@#$%^&*()-=+[{]}\\|;:\'",.<>/? ';

            const scoreLine = (line: string): number => {
              const trimmed = line.trim();
              if (/^(using\s+|import\s+|from\s+|\/\/|\/\*|\*|#include\b)/.test(trimmed)) return 1;
              if (declRe.test(trimmed)) return 5;
              if (callRe.test(trimmed)) return 4;
              if (assignRe.test(trimmed)) return 3;
              return 2;
            };

            let bestEditor: MonacoEditor | null = null;
            let bestMatch: MonacoMatch | null = null;
            let bestScore = 0;

            for (const ed of editors) {
              const dom = ed.getDomNode?.();
              if (dom && dom.offsetParent === null) continue;
              const model = ed.getModel?.();
              if (!model?.findMatches) continue;

              // First try whole-word match; fall back to substring match (e.g. string literals like "HealthCheck")
              let matches = model.findMatches(searchTerm, false, false, false, wordSep, false);
              if (matches.length === 0) {
                matches = model.findMatches(searchTerm, false, false, false, null, false);
              }
              for (const m of matches) {
                const lineText = model.getLineContent?.(m.range.startLineNumber) ?? '';
                const score = scoreLine(lineText);
                if (score > bestScore) {
                  bestScore = score;
                  bestEditor = ed;
                  bestMatch = m;
                  if (score >= 5) break;
                }
              }
              if (bestScore >= 5) break;
            }

            if (bestEditor && bestMatch) {
              bestEditor.revealLineInCenter?.(bestMatch.range.startLineNumber);
              bestEditor.setSelection?.(bestMatch.range);
              bestEditor.focus?.();
              return true;
            }
            return false;
          },
        });
        const found = Boolean(results?.[0]?.result);
        sendResponse({ ok: true, found });
      } catch {
        sendResponse({ ok: false, found: false });
      }
    })();
    return true;
  }

  if (message?.type === 'READ_MONACO_SELECTION') {
    (async () => {
      try {
        const tabId = _sender.tab?.id;
        if (!tabId) {
          sendResponse({ ok: false, text: '', surroundingContext: '' });
          return;
        }
        const results = await chrome.scripting.executeScript({
          target: { tabId },
          world: 'MAIN',
          func: (): { text: string; surroundingContext: string } => {
            type MonacoSelection = {
              isEmpty?: () => boolean;
              startLineNumber: number;
              startColumn: number;
              endLineNumber: number;
              endColumn: number;
            };
            type MonacoModel = {
              getValueInRange?: (range: MonacoSelection) => string;
              getLineCount?: () => number;
              getLineContent?: (line: number) => string;
            };
            type MonacoEditor = {
              getSelection?: () => MonacoSelection | null;
              getModel?: () => MonacoModel | null;
              getModifiedEditor?: () => MonacoEditor | null;
              getOriginalEditor?: () => MonacoEditor | null;
            };

            const editors: MonacoEditor[] = [];
            const pushEd = (ed: MonacoEditor | null | undefined) => {
              if (ed && typeof ed.getSelection === 'function' && !editors.includes(ed)) {
                editors.push(ed);
              }
            };

            const roots = Array.from(
              document.querySelectorAll('.monaco-diff-editor, .monaco-editor:not(.rename-box)'),
            );
            for (const root of roots) {
              let cur: HTMLElement | null = root as HTMLElement;
              for (let d = 0; cur && d < 12; d += 1, cur = cur.parentElement) {
                const rKey = Object.keys(cur).find(
                  (k) => k.startsWith('__reactFiber') || k.startsWith('__reactInternalInstance'),
                );
                if (!rKey) continue;
                let fiber = (cur as unknown as Record<string, unknown>)[rKey] as
                  | { stateNode?: Record<string, unknown>; return?: unknown }
                  | undefined;
                for (let f = 0; fiber && f < 20; f += 1) {
                  const sn = fiber.stateNode;
                  if (sn && typeof sn === 'object') {
                    for (const k of Object.keys(sn)) {
                      const v = sn[k] as MonacoEditor | undefined;
                      if (!v || typeof v !== 'object') continue;
                      if (typeof v.getModifiedEditor === 'function') {
                        pushEd(v.getModifiedEditor());
                        pushEd(v.getOriginalEditor?.());
                      } else {
                        pushEd(v);
                      }
                    }
                  }
                  fiber = fiber.return as typeof fiber;
                }
              }
            }

            for (const ed of editors) {
              const sel = ed.getSelection?.();
              if (!sel) continue;
              const empty =
                typeof sel.isEmpty === 'function'
                  ? sel.isEmpty()
                  : sel.startLineNumber === sel.endLineNumber &&
                    sel.startColumn === sel.endColumn;
              if (empty) continue;
              const model = ed.getModel?.();
              const text = model?.getValueInRange?.(sel)?.trim() ?? '';
              if (text.length >= 2) {
                const totalLines = model?.getLineCount?.() ?? sel.endLineNumber;
                const fromLine = Math.max(1, sel.startLineNumber - 20);
                const toLine = Math.min(totalLines, sel.endLineNumber + 30);
                const ctxLines: string[] = [];
                for (let ln = fromLine; ln <= toLine; ln += 1) {
                  ctxLines.push(`${ln}: ${model?.getLineContent?.(ln) ?? ''}`);
                }
                return {
                  text: text.slice(0, 4000),
                  surroundingContext: ctxLines.join('\n').slice(0, 5000),
                };
              }
            }
            return { text: '', surroundingContext: '' };
          },
        });
        const payload = (results?.[0]?.result ?? { text: '', surroundingContext: '' }) as {
          text: string;
          surroundingContext: string;
        };
        sendResponse({ ok: true, ...payload });
      } catch {
        sendResponse({ ok: false, text: '', surroundingContext: '' });
      }
    })();
    return true;
  }

  return false;
});
