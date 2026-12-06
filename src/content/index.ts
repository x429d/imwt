import { DEFAULT_SETTINGS, type ExtensionSettings } from "../core/settings";
import { loadSettings, onSettingsChange } from "../shared/storage";
import { clearAllPreviews, renderMessagePreviews } from "./renderer";

const MESSAGE_SELECTOR =
  '.chat-line__message, [data-a-target="chat-line-message"], .seventv-message, .vod-message, [data-test-selector="message-layout"], .video-chat__message, .video-chat__message-list-wrapper li, [class*="vod-message"]';

const CHAT_CONTAINER_SELECTORS = [
  ".chat-scrollable-area__message-container",
  ".seventv-chat-list",
  ".video-chat__message-list-wrapper",
  '[data-test-selector="video-chat-message-list-wrapper"]',
  '[class*="video-chat__message-list"]',
  '[role="log"].chat-list--default',
  '[data-a-target="chat-scroller"]',
  ".video-chat",
] as const;
const MAX_PENDING_NODES = 120;

function findChatContainer(): Element | null {
  for (const selector of CHAT_CONTAINER_SELECTORS) {
    const el = document.querySelector(selector);
    if (el) {
      return el;
    }
  }
  return null;
}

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
  if (nestedMessages.length > 0) {
    for (const msg of nestedMessages) {
      renderMessagePreviews(msg, currentSettings);
    }
    return;
  }
  const parentMessage = el.closest(MESSAGE_SELECTOR);
  if (parentMessage) {
    renderMessagePreviews(parentMessage, currentSettings);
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
        if (added.nodeType === Node.ELEMENT_NODE) {
          queueNode(added);
        } else if (
          added.nodeType === Node.TEXT_NODE &&
          added.nodeValue?.includes("https://") &&
          mutation.target.nodeType === Node.ELEMENT_NODE
        ) {
          queueNode(mutation.target);
        }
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
  const container = findChatContainer();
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
      const found = findChatContainer();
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

let routeReattachTimer: ReturnType<typeof setTimeout> | null = null;

function handleRouteChange(): void {
  if (observedContainer && !observedContainer.isConnected) {
    detachChatObservers();
    ensureChatObserver();
    return;
  }
  if (routeReattachTimer) {
    clearTimeout(routeReattachTimer);
  }
  const previousContainer = observedContainer;
  routeReattachTimer = setTimeout(() => {
    routeReattachTimer = null;
    const latestContainer = findChatContainer();
    if (
      (observedContainer && !observedContainer.isConnected) ||
      (latestContainer && latestContainer !== previousContainer)
    ) {
      detachChatObservers();
    }
    ensureChatObserver();
  }, 250);
}

async function bootstrap(): Promise<void> {
  currentSettings = await loadSettings();
  ensureChatObserver();

  window.addEventListener("popstate", handleRouteChange);

  const nav = (window as unknown as { navigation?: EventTarget }).navigation;
  nav?.addEventListener("currententrychange", handleRouteChange);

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
