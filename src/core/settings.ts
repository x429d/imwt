export interface ExtensionSettings {
  enabled: boolean;
  maxWidthPx: number;
  maxHeightPx: number;
  allowAnimated: boolean;
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  enabled: true,
  maxWidthPx: 280,
  maxHeightPx: 220,
  allowAnimated: true,
};

const MIN_SIZE_PX = 80;
const MAX_SIZE_PX = 600;

function clampSize(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  const rounded = Math.round(value);
  return Math.min(MAX_SIZE_PX, Math.max(MIN_SIZE_PX, rounded));
}

export function sanitizeSettings(
  partial: Partial<ExtensionSettings> | null | undefined,
): ExtensionSettings {
  if (!partial) {
    return { ...DEFAULT_SETTINGS };
  }
  return {
    enabled:
      typeof partial.enabled === "boolean"
        ? partial.enabled
        : DEFAULT_SETTINGS.enabled,
    maxWidthPx: clampSize(partial.maxWidthPx, DEFAULT_SETTINGS.maxWidthPx),
    maxHeightPx: clampSize(partial.maxHeightPx, DEFAULT_SETTINGS.maxHeightPx),
    allowAnimated:
      typeof partial.allowAnimated === "boolean"
        ? partial.allowAnimated
        : DEFAULT_SETTINGS.allowAnimated,
  };
}
