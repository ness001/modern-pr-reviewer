import { useEffect, useState } from 'react';
import type { UiStrings } from '../config/i18n';
import type { ExtensionSettings, ReasoningEffort } from '../types/pr-chapters';

interface OpenAiProviderFieldsProps {
  settings: ExtensionSettings;
  strings: UiStrings;
  models: string[];
  loadingModels: boolean;
  modelsError: string | null;
  onChange: (next: ExtensionSettings) => void;
  onLoadModels: () => void;
}

export function OpenAiProviderFields({
  settings,
  strings,
  models,
  loadingModels,
  modelsError,
  onChange,
  onLoadModels,
}: OpenAiProviderFieldsProps) {
  const [customMode, setCustomMode] = useState(false);

  useEffect(() => {
    if (models.length > 0 && models.includes(settings.model)) {
      setCustomMode(false);
    }
  }, [models, settings.model]);

  const showSelect = models.length > 0 && !customMode;
  const selectOptions =
    settings.model && !models.includes(settings.model) ? [settings.model, ...models] : models;

  return (
    <>
      <label className="mpr-opt-field">
        <span>{strings.baseUrlLabel}</span>
        <input
          type="url"
          className="mpr-opt-input"
          value={settings.endpoint}
          onChange={(e) => onChange({ ...settings, endpoint: e.target.value })}
          placeholder="https://api.openai.com/v1"
        />
      </label>

      <label className="mpr-opt-field">
        <span>{strings.apiKeyLabel}</span>
        <input
          type="password"
          className="mpr-opt-input"
          value={settings.apiKey}
          onChange={(e) => onChange({ ...settings, apiKey: e.target.value })}
          placeholder="sk-..."
        />
      </label>

      <div className="mpr-opt-field">
        <div className="mpr-opt-label-row">
          <span>{strings.modelLabel}</span>
          <div className="mpr-opt-label-actions">
            {models.length > 0 && (
              <button
                type="button"
                className="mpr-opt-btn-small"
                onClick={() => setCustomMode((v) => !v)}
              >
                {customMode ? strings.useModelList : strings.customModel}
              </button>
            )}
            <button
              type="button"
              className="mpr-opt-btn-small"
              onClick={onLoadModels}
              disabled={loadingModels || !settings.endpoint.trim()}
              style={{ cursor: loadingModels ? 'wait' : undefined }}
            >
              {loadingModels ? strings.loadingModels : strings.loadModels}
            </button>
          </div>
        </div>

        {showSelect ? (
          <select
            className="mpr-opt-input"
            value={settings.model}
            onChange={(e) => onChange({ ...settings, model: e.target.value })}
          >
            {selectOptions.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="text"
            className="mpr-opt-input"
            value={settings.model}
            onChange={(e) => onChange({ ...settings, model: e.target.value })}
            placeholder="gpt-4o-mini"
          />
        )}

        {modelsError && (
          <div role="alert" className="mpr-opt-error">
            {modelsError}
          </div>
        )}
      </div>

      <label className="mpr-opt-field">
        <span>{strings.reasoningEffortLabel}</span>
        <select
          className="mpr-opt-input"
          value={settings.reasoningEffort}
          onChange={(e) =>
            onChange({ ...settings, reasoningEffort: e.target.value as ReasoningEffort })
          }
        >
          <option value="default">{strings.reasoningEffortDefault}</option>
          <option value="low">{strings.reasoningEffortLow}</option>
          <option value="medium">{strings.reasoningEffortMedium}</option>
          <option value="high">{strings.reasoningEffortHigh}</option>
        </select>
      </label>
    </>
  );
}
