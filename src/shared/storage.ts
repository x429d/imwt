import {
  DEFAULT_SETTINGS,
  type ExtensionSettings,
  sanitizeSettings,
} from "../core/settings";

const STORAGE_KEY = "imtw_settings";

function hasChromeStorage(): boolean {
  return typeof chrome !== "undefined" && Boolean(chrome.storage?.sync);
}

export async function loadSettings(): Promise<ExtensionSettings> {
  if (!hasChromeStorage()) {
    return { ...DEFAULT_SETTINGS };
  }
  const result = await chrome.storage.sync.get(STORAGE_KEY);
  const raw = result[STORAGE_KEY] as Partial<ExtensionSettings> | undefined;
  return sanitizeSettings(raw);
}

export async function saveSettings(
  patch: Partial<ExtensionSettings>,
): Promise<ExtensionSettings> {
  const current = await loadSettings();
  const next = sanitizeSettings({ ...current, ...patch });
  if (hasChromeStorage()) {
    await chrome.storage.sync.set({ [STORAGE_KEY]: next });
  }
  return next;
}

export function onSettingsChange(
  listener: (next: ExtensionSettings) => void,
): () => void {
  if (!hasChromeStorage() || !chrome.storage.onChanged) {
    return () => {};
  }

  const handler = (
    changes: Record<string, chrome.storage.StorageChange>,
    areaName: string,
  ): void => {
    if (areaName !== "sync" || !(STORAGE_KEY in changes)) {
      return;
    }
    const raw = changes[STORAGE_KEY]?.newValue as
      | Partial<ExtensionSettings>
      | undefined;
    listener(sanitizeSettings(raw));
  };

  chrome.storage.onChanged.addListener(handler);
  return () => chrome.storage.onChanged.removeListener(handler);
}
