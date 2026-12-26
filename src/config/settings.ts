import {
  DEFAULT_SETTINGS,
  type ExtensionSettings,
  type ReasoningEffort,
  type UiLanguage,
} from '../types/pr-chapters';

export const SETTINGS_KEY = 'mpr:settings:v1';

export const MIN_TIMEOUT_SECONDS = 10;
export const MAX_TIMEOUT_SECONDS = 600;

const VALID_LANGUAGES = new Set<UiLanguage>(['en', 'zh']);
const VALID_REASONING_EFFORTS = new Set<ReasoningEffort>(['default', 'low', 'medium', 'high']);

function toNonNegativeInt(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function toTimeoutSeconds(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number.parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_TIMEOUT_SECONDS, Math.max(MIN_TIMEOUT_SECONDS, Math.floor(n)));
}

export function normalizeSettings(raw: unknown): ExtensionSettings {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Partial<ExtensionSettings>;
  const language = VALID_LANGUAGES.has(input.language as UiLanguage)
    ? (input.language as UiLanguage)
    : DEFAULT_SETTINGS.language;
  const reasoningEffort = VALID_REASONING_EFFORTS.has(input.reasoningEffort as ReasoningEffort)
    ? (input.reasoningEffort as ReasoningEffort)
    : DEFAULT_SETTINGS.reasoningEffort;

  return {
    endpoint: typeof input.endpoint === 'string' ? input.endpoint.trim() : DEFAULT_SETTINGS.endpoint,
    apiKey: typeof input.apiKey === 'string' ? input.apiKey.trim() : DEFAULT_SETTINGS.apiKey,
    model: typeof input.model === 'string' ? input.model.trim() : DEFAULT_SETTINGS.model,
    reasoningEffort,
    language,
    maxDiffFiles: toNonNegativeInt(input.maxDiffFiles, DEFAULT_SETTINGS.maxDiffFiles),
    maxDiffLinesPerFile: toNonNegativeInt(
      input.maxDiffLinesPerFile,
      DEFAULT_SETTINGS.maxDiffLinesPerFile,
    ),
    timeoutSeconds: toTimeoutSeconds(input.timeoutSeconds, DEFAULT_SETTINGS.timeoutSeconds),
  };
}

export interface SettingsValidationResult {
  ok: boolean;
  error?: string;
  settings?: ExtensionSettings;
}

export function validateSettingsForSave(
  raw: ExtensionSettings,
  language: UiLanguage = raw.language,
): SettingsValidationResult {
  const normalized = normalizeSettings(raw);
  const isZh = language === 'zh';

  if (!normalized.endpoint) {
    return {
      ok: false,
      error: isZh ? 'Base URL 不能为空。' : 'Base URL cannot be empty.',
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(normalized.endpoint);
  } catch {
    return {
      ok: false,
      error: isZh ? 'Base URL 必须是有效的 http(s) 地址。' : 'Base URL must be a valid http(s) URL.',
    };
  }
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return {
      ok: false,
      error: isZh ? 'Base URL 必须使用 http:// 或 https://。' : 'Base URL must use http:// or https://.',
    };
  }

  if (!normalized.model) {
    return {
      ok: false,
      error: isZh ? '模型名称不能为空。' : 'Model name cannot be empty.',
    };
  }

  const rawTimeout = Number(raw.timeoutSeconds);
  if (
    !Number.isFinite(rawTimeout) ||
    rawTimeout < MIN_TIMEOUT_SECONDS ||
    rawTimeout > MAX_TIMEOUT_SECONDS
  ) {
    return {
      ok: false,
      error: isZh
        ? `请求超时需在 ${MIN_TIMEOUT_SECONDS}–${MAX_TIMEOUT_SECONDS} 秒之间。`
        : `Request timeout must be between ${MIN_TIMEOUT_SECONDS} and ${MAX_TIMEOUT_SECONDS} seconds.`,
    };
  }

  return { ok: true, settings: normalized };
}

export async function loadSettings(): Promise<ExtensionSettings> {
  const data = await chrome.storage.local.get(SETTINGS_KEY);
  return normalizeSettings(data[SETTINGS_KEY]);
}
