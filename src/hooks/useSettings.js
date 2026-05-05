import { useState, useEffect } from 'react';
import { DEFAULT_PARAMS } from '../services/api';

const SETTINGS_KEY = 'bitnet_settings';

const DEFAULT_SETTINGS = {
  apiUrl: 'http://localhost:8080',
  systemPrompt: 'You are a helpful, harmless, and honest AI assistant.',
  ...DEFAULT_PARAMS,
};

export function useSettings() {
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      try {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      } catch {
        // ignore
      }
    }
    return DEFAULT_SETTINGS;
  });

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const resetSettings = () => setSettings(DEFAULT_SETTINGS);

  return { settings, updateSetting, resetSettings };
}
