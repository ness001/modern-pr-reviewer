export function normalizeOpenAiBaseUrl(input: string): string {
  const trimmed = input.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  return trimmed
    .replace(/\/chat\/completions$/i, '')
    .replace(/\/models$/i, '');
}

export function resolveChatCompletionsUrl(endpoint: string): string {
  const base = normalizeOpenAiBaseUrl(endpoint);
  if (!base) return '';
  return `${base}/chat/completions`;
}

export function resolveModelsUrl(endpoint: string): string {
  const base = normalizeOpenAiBaseUrl(endpoint);
  if (!base) return '';
  return `${base}/models`;
}

export async function fetchOpenAiModels(endpoint: string, apiKey: string): Promise<string[]> {
  const url = resolveModelsUrl(endpoint);
  if (!url) throw new Error('Enter a Base URL or Endpoint first.');

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...(apiKey.trim() ? { Authorization: `Bearer ${apiKey.trim()}` } : {}),
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Models API ${res.status}: ${body.slice(0, 180)}`);
  }

  const json = (await res.json()) as {
    data?: Array<{ id?: string }>;
    models?: Array<{ id?: string; name?: string }>;
  };

  const ids = [
    ...(json.data ?? []).map((m) => m.id),
    ...(json.models ?? []).map((m) => m.id ?? m.name),
  ].filter((id): id is string => typeof id === 'string' && id.trim().length > 0);

  return Array.from(new Set(ids)).sort((a, b) => a.localeCompare(b));
}
