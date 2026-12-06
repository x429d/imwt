export function t(key: string, fallback: string): string {
  try {
    const localized = globalThis.chrome?.i18n?.getMessage?.(key);
    return localized || fallback;
  } catch {
    return fallback;
  }
}
