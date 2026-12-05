import { loadSettings, saveSettings } from "../shared/storage";

async function initPopup(): Promise<void> {
  const enabledInput = document.getElementById(
    "enabled",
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

  if (!enabledInput || !animatedInput || !maxWidthInput || !maxHeightInput) {
    return;
  }

  const settings = await loadSettings();
  enabledInput.checked = settings.enabled;
  animatedInput.checked = settings.allowAnimated;
  maxWidthInput.value = String(settings.maxWidthPx);
  maxHeightInput.value = String(settings.maxHeightPx);

  const persist = async (): Promise<void> => {
    const updated = await saveSettings({
      enabled: enabledInput.checked,
      allowAnimated: animatedInput.checked,
      maxWidthPx: Number(maxWidthInput.value),
      maxHeightPx: Number(maxHeightInput.value),
    });
    maxWidthInput.value = String(updated.maxWidthPx);
    maxHeightInput.value = String(updated.maxHeightPx);
    if (statusEl) {
      statusEl.textContent = "Сохранено";
    }
  };

  enabledInput.addEventListener("change", () => void persist());
  animatedInput.addEventListener("change", () => void persist());
  maxWidthInput.addEventListener("change", () => void persist());
  maxHeightInput.addEventListener("change", () => void persist());
}

void initPopup();
