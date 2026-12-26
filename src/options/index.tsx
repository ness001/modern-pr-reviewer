import { useEffect, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { fetchOpenAiModels } from '../api/openai-provider';
import { getUiStrings } from '../config/i18n';
import {
  loadSettings,
  MAX_TIMEOUT_SECONDS,
  MIN_TIMEOUT_SECONDS,
  SETTINGS_KEY,
  validateSettingsForSave,
} from '../config/settings';
import {
  DEFAULT_SETTINGS,
  type ExtensionSettings,
  type UiLanguage,
} from '../types/pr-chapters';
import { OpenAiProviderFields } from './OpenAiProviderFields';

interface ListModelsResponse {
  ok: boolean;
  models?: string[];
  error?: string;
}

function OptionsApp() {
  const [settings, setSettings] = useState<ExtensionSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [models, setModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelsError, setModelsError] = useState<string | null>(null);

  const t = getUiStrings(settings.language);

  useEffect(() => {
    void loadSettings().then((loaded) => setSettings(loaded));
  }, []);

  const handleLoadModels = async () => {
    setLoadingModels(true);
    setModelsError(null);
    try {
      let loaded: string[];
      try {
        const res = (await chrome.runtime.sendMessage({
          type: 'LIST_MODELS',
          payload: { endpoint: settings.endpoint, apiKey: settings.apiKey },
        })) as ListModelsResponse | undefined;
        if (!res?.ok || !res.models) {
          throw new Error(res?.error ?? 'Background worker failed to load model list.');
        }
        loaded = res.models;
      } catch {
        // Fallback: direct fetch from options page (works for CORS-enabled local gateways like 127.0.0.1).
        loaded = await fetchOpenAiModels(settings.endpoint, settings.apiKey);
      }

      setModels(loaded);
      if (loaded.length > 0 && !loaded.includes(settings.model)) {
        setSettings((prev) => ({ ...prev, model: loaded[0] }));
      }
    } catch (err) {
      setModelsError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingModels(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    const result = validateSettingsForSave(settings, settings.language);
    if (!result.ok || !result.settings) {
      setSaved(false);
      setSaveError(result.error ?? 'Invalid settings.');
      return;
    }
    setSettings(result.settings);
    await chrome.storage.local.set({ [SETTINGS_KEY]: result.settings });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  return (
    <main className="mpr-opt-main">
      <h1 className="mpr-opt-title">{t.optionsHeading}</h1>
      <p className="mpr-opt-intro">{t.optionsIntro}</p>
      <form className="mpr-opt-form" onSubmit={handleSave}>
        <label className="mpr-opt-field">
          <span>{t.languageLabel}</span>
          <select
            className="mpr-opt-input"
            value={settings.language}
            onChange={(e) =>
              setSettings({ ...settings, language: e.target.value as UiLanguage })
            }
          >
            <option value="en">English</option>
            <option value="zh">简体中文</option>
          </select>
        </label>

        <OpenAiProviderFields
          settings={settings}
          strings={t}
          models={models}
          loadingModels={loadingModels}
          modelsError={modelsError}
          onChange={setSettings}
          onLoadModels={() => void handleLoadModels()}
        />

        <div className="mpr-opt-grid">
          <label className="mpr-opt-field">
            <span>{t.maxDiffFilesLabel}</span>
            <input
              type="number"
              className="mpr-opt-input"
              min={0}
              step={1}
              value={settings.maxDiffFiles}
              placeholder={t.unlimitedPlaceholder}
              onChange={(e) => {
                const n = Number.parseInt(e.target.value, 10);
                setSettings({ ...settings, maxDiffFiles: Number.isFinite(n) && n >= 0 ? n : 0 });
              }}
            />
          </label>
          <label className="mpr-opt-field">
            <span>{t.maxDiffLinesLabel}</span>
            <input
              type="number"
              className="mpr-opt-input"
              min={0}
              step={1}
              value={settings.maxDiffLinesPerFile}
              placeholder={t.unlimitedPlaceholder}
              onChange={(e) => {
                const n = Number.parseInt(e.target.value, 10);
                setSettings({
                  ...settings,
                  maxDiffLinesPerFile: Number.isFinite(n) && n >= 0 ? n : 0,
                });
              }}
            />
          </label>
        </div>

        <label className="mpr-opt-field">
          <span>{t.timeoutSecondsLabel}</span>
          <input
            type="number"
            className="mpr-opt-input"
            min={MIN_TIMEOUT_SECONDS}
            max={MAX_TIMEOUT_SECONDS}
            step={1}
            value={settings.timeoutSeconds}
            onChange={(e) => {
              const n = Number.parseInt(e.target.value, 10);
              setSettings({
                ...settings,
                timeoutSeconds: Number.isFinite(n) ? n : DEFAULT_SETTINGS.timeoutSeconds,
              });
            }}
          />
        </label>

        {saveError && (
          <div role="alert" className="mpr-opt-error">
            {saveError}
          </div>
        )}

        <div className="mpr-opt-footer">
          <button type="submit" className="mpr-opt-btn-primary">
            {t.save}
          </button>
          {saved && <span className="mpr-opt-saved">{t.saved}</span>}
        </div>
      </form>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<OptionsApp />);
