import { DEFAULT_SETTINGS, type ExtensionSettings } from "../core/settings";
import { loadSettings, onSettingsChange } from "../shared/storage";
import { clearAllPreviews, renderMessagePreviews } from "./renderer";

const MESSAGE_SELECTOR =
  '.chat-line__message, [data-a-target="chat-line-message"], .seventv-message';

let currentSettings: ExtensionSettings = { ...DEFAULT_SETTINGS };

function scanNode(node: Node): void {
  if (!(node instanceof Element)) {
    return;
  }
  if (node.matches(MESSAGE_SELECTOR)) {
    renderMessagePreviews(node, currentSettings);
  }
  const nestedMessages = node.querySelectorAll(MESSAGE_SELECTOR);
  for (const msg of nestedMessages) {
    renderMessagePreviews(msg, currentSettings);
  }
}

function scanAllExisting(): void {
  if (!currentSettings.enabled) {
    return;
  }
  const messages = document.querySelectorAll(MESSAGE_SELECTOR);
  for (const msg of messages) {
    renderMessagePreviews(msg, currentSettings);
  }
}

async function bootstrap(): Promise<void> {
  currentSettings = await loadSettings();
  scanAllExisting();

  const observer = new MutationObserver((mutations) => {
    if (!currentSettings.enabled) {
      return;
    }
    for (const mutation of mutations) {
      for (const added of mutation.addedNodes) {
        scanNode(added);
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  onSettingsChange((nextSettings) => {
    currentSettings = nextSettings;
    clearAllPreviews(document);
    scanAllExisting();
  });
}

void bootstrap();
