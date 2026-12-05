import { DEFAULT_SETTINGS, type ExtensionSettings } from "../core/settings";
import { loadSettings, onSettingsChange } from "../shared/storage";
import { clearAllPreviews, renderMessagePreviews } from "./renderer";

const MESSAGE_SELECTOR =
  '.chat-line__message, [data-a-target="chat-line-message"], .seventv-message';

const CHAT_CONTAINER_SELECTOR =
  '.chat-scrollable-area__message-container, [role="log"].chat-list--default, .seventv-chat-list, [role="log"]';
const MAX_PENDING_NODES = 120;

let currentSettings: ExtensionSettings = { ...DEFAULT_SETTINGS };
let observedContainer: Element | null = null;
let chatObserver: MutationObserver | null = null;
let mountObserver: MutationObserver | null = null;
let containerLifecycleObserver: MutationObserver | null = null;

const pendingNodes = new Set<Element>();
let flushScheduled = false;

function processElementTree(el: Element): void {
  if (!el.isConnected) {
    return;
  }
  if (el.matches(MESSAGE_SELECTOR)) {
    renderMessagePreviews(el, currentSettings);
    return;
  }
  const nestedMessages = el.querySelectorAll(MESSAGE_SELECTOR);
  for (const msg of nestedMessages) {
    renderMessagePreviews(msg, currentSettings);
  }
}

function flushPendingNodes(): void {
  flushScheduled = false;
  if (!currentSettings.enabled || pendingNodes.size === 0) {
    pendingNodes.clear();
    return;
  }
  for (const el of pendingNodes) {
    processElementTree(el);
  }
  pendingNodes.clear();
}

function queueNode(node: Node): void {
  if (document.hidden || node.nodeType !== Node.ELEMENT_NODE) {
    return;
  }
  if (pendingNodes.size >= MAX_PENDING_NODES) {
    const oldest = pendingNodes.values().next().value;
    if (oldest) {
      pendingNodes.delete(oldest);
    }
  }
  pendingNodes.add(node as Element);
  if (!flushScheduled) {
    flushScheduled = true;
    requestAnimationFrame(flushPendingNodes);
  }
}

function scanAllExisting(root: ParentNode = document): void {
  if (!currentSettings.enabled) {
    return;
  }
  const messages = root.querySelectorAll(MESSAGE_SELECTOR);
  for (const msg of messages) {
    renderMessagePreviews(msg, currentSettings);
  }
}

function detachChatObservers(): void {
  chatObserver?.disconnect();
  chatObserver = null;
  containerLifecycleObserver?.disconnect();
  containerLifecycleObserver = null;
  observedContainer = null;
  pendingNodes.clear();
}

function attachToChatContainer(container: Element): void {
  if (observedContainer === container) {
    return;
  }
  detachChatObservers();
  mountObserver?.disconnect();
  mountObserver = null;

  observedContainer = container;
  scanAllExisting(container);

  chatObserver = new MutationObserver((mutations) => {
    if (!currentSettings.enabled || document.hidden) {
      return;
    }
    for (const mutation of mutations) {
      for (const added of mutation.addedNodes) {
        queueNode(added);
      }
    }
  });

  chatObserver.observe(container, {
    childList: true,
    subtree: true,
  });

  const parent = container.parentElement;
  if (parent) {
    containerLifecycleObserver = new MutationObserver(() => {
      if (observedContainer && !observedContainer.isConnected) {
        detachChatObservers();
        ensureChatObserver();
      }
    });
    containerLifecycleObserver.observe(parent, {
      childList: true,
      subtree: false,
    });
  }
}

let mountCheckScheduled = false;

function ensureChatObserver(): void {
  const container = document.querySelector(CHAT_CONTAINER_SELECTOR);
  if (container) {
    attachToChatContainer(container);
    return;
  }

  if (mountObserver) {
    return;
  }

  mountObserver = new MutationObserver(() => {
    if (mountCheckScheduled) {
      return;
    }
    mountCheckScheduled = true;
    requestAnimationFrame(() => {
      mountCheckScheduled = false;
      const found = document.querySelector(CHAT_CONTAINER_SELECTOR);
      if (found) {
        attachToChatContainer(found);
      }
    });
  });

  mountObserver.observe(document.body, {
    childList: true,
    subtree: true,
  });
}

async function bootstrap(): Promise<void> {
  currentSettings = await loadSettings();
  ensureChatObserver();

  window.addEventListener("popstate", () => {
    if (observedContainer && !observedContainer.isConnected) {
      detachChatObservers();
    }
    ensureChatObserver();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pendingNodes.clear();
      return;
    }
    if (observedContainer?.isConnected) {
      scanAllExisting(observedContainer);
    } else {
      ensureChatObserver();
    }
  });

  onSettingsChange((nextSettings) => {
    currentSettings = nextSettings;
    clearAllPreviews(observedContainer ?? document);
    scanAllExisting(observedContainer ?? document);
  });
}

void bootstrap();
