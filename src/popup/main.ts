import { t } from "../shared/i18n";
import { loadSettings, saveSettings } from "../shared/storage";

function applyPopupTranslations(): void {
  const elements = document.querySelectorAll<HTMLElement>("[data-i18n]");
  for (const el of elements) {
    const key = el.getAttribute("data-i18n");
    if (key) {
      el.textContent = t(key, el.textContent ?? "");
    }
  }
}

async function initPopup(): Promise<void> {
  applyPopupTranslations();
  const enabledInput = document.getElementById(
    "enabled",
  ) as HTMLInputElement | null;
  const hideLinksInput = document.getElementById(
    "hideLinks",
  ) as HTMLInputElement | null;
  const fitChatWidthInput = document.getElementById(
    "fitChatWidth",
  ) as HTMLInputElement | null;
  const animatedInput = document.getElementById(
    "allowAnimated",
  ) as HTMLInputElement | null;
  const maxWidthInput = document.getElementById(
    "maxWidthPx",
  ) as HTMLInputElement | null;
  const maxHeightInput = document.getElementById(
    "maxHeightPx",
  ) as HTMLInputElement | null;
  const statusEl = document.getElementById("status");

  if (
    !enabledInput ||
    !hideLinksInput ||
    !fitChatWidthInput ||
    !animatedInput ||
    !maxWidthInput ||
    !maxHeightInput
  ) {
    return;
  }

  const syncWidthDisabled = (): void => {
    maxWidthInput.disabled = fitChatWidthInput.checked;
  };

  const settings = await loadSettings();
  enabledInput.checked = settings.enabled;
  hideLinksInput.checked = settings.hideLinks;
  fitChatWidthInput.checked = settings.fitChatWidth;
  animatedInput.checked = settings.allowAnimated;
  maxWidthInput.value = String(settings.maxWidthPx);
  maxHeightInput.value = String(settings.maxHeightPx);
  syncWidthDisabled();

  const persist = async (): Promise<void> => {
    syncWidthDisabled();
    const updated = await saveSettings({
      enabled: enabledInput.checked,
      hideLinks: hideLinksInput.checked,
      fitChatWidth: fitChatWidthInput.checked,
      allowAnimated: animatedInput.checked,
      maxWidthPx: Number(maxWidthInput.value),
      maxHeightPx: Number(maxHeightInput.value),
    });
    maxWidthInput.value = String(updated.maxWidthPx);
    maxHeightInput.value = String(updated.maxHeightPx);
    if (statusEl) {
      statusEl.textContent = t("statusSaved", "Saved");
    }
  };

  enabledInput.addEventListener("change", () => void persist());
  hideLinksInput.addEventListener("change", () => void persist());
  fitChatWidthInput.addEventListener("change", () => void persist());
  animatedInput.addEventListener("change", () => void persist());
  maxWidthInput.addEventListener("change", () => void persist());
  maxHeightInput.addEventListener("change", () => void persist());
}

void initPopup();
