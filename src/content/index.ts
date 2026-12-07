import { DEFAULT_SETTINGS, type ExtensionSettings } from "../core/settings";
import { loadSettings, onSettingsChange } from "../shared/storage";
import { clearAllPreviews, renderMessagePreviews } from "./renderer";
import {
  findChatContainer,
  getSiteChatConfig,
  type SiteChatConfig,
} from "./sites";

const MAX_PENDING_NODES = 120;

let activeSite: SiteChatConfig | null = null;
let currentSettings: ExtensionSettings = { ...DEFAULT_SETTINGS };
let observedContainer: Element | null = null;
let chatObserver: MutationObserver | null = null;
let mountObserver: MutationObserver | null = null;
let containerLifecycleObserver: MutationObserver | null = null;

const pendingNodes = new Set<Element>();
let flushScheduled = false;

function processElementTree(el: Element, messageSelector: string): void {
  if (!el.isConnected) {
    return;
  }
  if (el.matches(messageSelector)) {
    renderMessagePreviews(el, currentSettings);
    return;
  }
  const nestedMessages = el.querySelectorAll(messageSelector);
  if (nestedMessages.length > 0) {
    for (const msg of nestedMessages) {
      renderMessagePreviews(msg, currentSettings);
    }
    return;
  }
  const parentMessage = el.closest(messageSelector);
  if (parentMessage) {
    renderMessagePreviews(parentMessage, currentSettings);
  }
}

function flushPendingNodes(): void {
  flushScheduled = false;
  if (!activeSite || !currentSettings.enabled || pendingNodes.size === 0) {
    pendingNodes.clear();
    return;
  }
  for (const el of pendingNodes) {
    processElementTree(el, activeSite.messageSelector);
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
  if (!activeSite || !currentSettings.enabled) {
    return;
  }
  const messages = root.querySelectorAll(activeSite.messageSelector);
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

function observeAncestorRemovals(container: Element): void {
  containerLifecycleObserver = new MutationObserver(() => {
    if (observedContainer && !observedContainer.isConnected) {
      detachChatObservers();
      ensureChatObserver();
    }
  });

  // Watch direct childList changes on each ancestor up to body so container
  // removal at any wrapper depth triggers re-attachment without subtree cost.
  let ancestor = container.parentElement;
  while (ancestor) {
    containerLifecycleObserver.observe(ancestor, {
      childList: true,
      subtree: false,
    });
    if (ancestor === document.body) {
      break;
    }
    ancestor = ancestor.parentElement;
  }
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

  observeAncestorRemovals(container);
}

let mountCheckScheduled = false;

function ensureChatObserver(): void {
  if (!activeSite || !document.body) {
    return;
  }
  const site = activeSite;
  const container = findChatContainer(site);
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
      const found = findChatContainer(site);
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
  if (!activeSite) {
    return;
  }
  const site = activeSite;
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
    const latestContainer = findChatContainer(site);
    if (
      (observedContainer && !observedContainer.isConnected) ||
      (latestContainer && latestContainer !== previousContainer)
    ) {
      detachChatObservers();
    }
    ensureChatObserver();
  }, 250);
}

function whenBodyReady(callback: () => void): void {
  if (document.body) {
    callback();
    return;
  }
  const bodyObserver = new MutationObserver(() => {
    if (document.body) {
      bodyObserver.disconnect();
      callback();
    }
  });
  bodyObserver.observe(document.documentElement, {
    childList: true,
    subtree: false,
  });
}

async function bootstrap(): Promise<void> {
  activeSite = getSiteChatConfig(window.location.hostname);
  if (!activeSite) {
    return;
  }

  currentSettings = await loadSettings();
  whenBodyReady(() => {
    ensureChatObserver();
  });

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
