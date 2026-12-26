import { useEffect, useState } from 'react';
import { loadSettings, normalizeSettings, SETTINGS_KEY } from '../config/settings';
import { DEFAULT_SETTINGS, type UiLanguage } from '../types/pr-chapters';

export function useLanguage(): UiLanguage {
  const [language, setLanguage] = useState<UiLanguage>(DEFAULT_SETTINGS.language);

  useEffect(() => {
    let cancelled = false;
    void loadSettings().then((settings) => {
      if (!cancelled) setLanguage(settings.language);
    });

    const handleChange = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string,
    ) => {
      if (areaName !== 'local' || !changes[SETTINGS_KEY]) return;
      setLanguage(normalizeSettings(changes[SETTINGS_KEY].newValue).language);
    };

    chrome.storage.onChanged.addListener(handleChange);
    return () => {
      cancelled = true;
      chrome.storage.onChanged.removeListener(handleChange);
    };
  }, []);

  return language;
}
