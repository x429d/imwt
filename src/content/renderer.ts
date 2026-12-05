import type { ExtensionSettings } from "../core/settings";
import {
  extractImageMatches,
  type ImageMatch,
  resolveImageUrl,
} from "../core/url-parser";

const PROCESSED_ATTR = "data-imtw-processed";
const PREVIEW_LIST_CLASS = "imtw-preview-list";
const PREVIEW_LIST_FULL_CLASS = "imtw-preview-list--full";
const HIDDEN_LINK_CLASS = "imtw-link-hidden";
const TEXT_WRAP_ATTR = "data-imtw-text-wrap";
const LIGHTBOX_ID = "imtw-lightbox";
const MAX_PREVIEWS_PER_MESSAGE = 4;

let activeLightboxCleanup: (() => void) | null = null;

function collectLinkCandidates(messageEl: Element): {
  candidates: string[];
  hasUnlinkedTextUrl: boolean;
} {
  const anchors = messageEl.getElementsByTagName("a");
  const candidates: string[] = [];

  for (const anchor of anchors) {
    const href = anchor.getAttribute("href");
    if (href) {
      candidates.push(href);
    }
  }

  const text = messageEl.textContent ?? "";
  const hasHttpsInText = text.includes("https://") || text.includes("HTTPS://");
  if (hasHttpsInText) {
    candidates.push(text);
  }

  return {
    candidates,
    hasUnlinkedTextUrl: hasHttpsInText,
  };
}

function hideRawTextUrls(
  messageEl: Element,
  originalUrls: readonly string[],
  hiddenElements: Element[],
): void {
  if (originalUrls.length === 0) {
    return;
  }
  const doc = messageEl.ownerDocument;
  const walker = doc.createTreeWalker(messageEl, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];

  let current = walker.nextNode();
  while (current) {
    if (current instanceof Text) {
      const parent = current.parentElement;
      if (
        parent &&
        !parent.closest("a") &&
        !parent.closest(`.${PREVIEW_LIST_CLASS}`) &&
        !parent.classList.contains(HIDDEN_LINK_CLASS)
      ) {
        textNodes.push(current);
      }
    }
    current = walker.nextNode();
  }

  for (const textNode of textNodes) {
    const value = textNode.nodeValue ?? "";
    if (!value.includes("https://")) {
      continue;
    }

    const fragment = doc.createDocumentFragment();
    let cursor = 0;
    let mutated = false;

    while (cursor < value.length) {
      let nearestIdx = -1;
      let matchedUrl = "";
      for (const url of originalUrls) {
        const idx = value.indexOf(url, cursor);
        if (idx !== -1 && (nearestIdx === -1 || idx < nearestIdx)) {
          nearestIdx = idx;
          matchedUrl = url;
        }
      }

      if (nearestIdx === -1) {
        fragment.appendChild(doc.createTextNode(value.slice(cursor)));
        break;
      }

      if (nearestIdx > cursor) {
        fragment.appendChild(
          doc.createTextNode(value.slice(cursor, nearestIdx)),
        );
      }

      const span = doc.createElement("span");
      span.className = HIDDEN_LINK_CLASS;
      span.setAttribute(TEXT_WRAP_ATTR, "1");
      span.textContent = matchedUrl;
      fragment.appendChild(span);
      hiddenElements.push(span);

      cursor = nearestIdx + matchedUrl.length;
      mutated = true;
    }

    if (mutated && textNode.parentNode) {
      textNode.parentNode.replaceChild(fragment, textNode);
    }
  }
}

function hideMatchedLinks(
  messageEl: Element,
  matches: readonly ImageMatch[],
  allowAnimated: boolean,
  checkRawText: boolean,
): Element[] {
  const hiddenElements: Element[] = [];
  const matchedUrls = new Set(matches.map((m) => m.imageUrl));
  const originalUrls = matches.map((m) => m.originalUrl);

  const anchors = messageEl.getElementsByTagName("a");
  let matchedAnchorCount = 0;
  for (const anchor of anchors) {
    const href = anchor.getAttribute("href");
    if (!href) {
      continue;
    }
    const resolved = resolveImageUrl(href, allowAnimated);
    if (resolved && matchedUrls.has(resolved.imageUrl)) {
      anchor.classList.add(HIDDEN_LINK_CLASS);
      hiddenElements.push(anchor);
      matchedAnchorCount += 1;
    }
  }

  if (checkRawText && matchedAnchorCount < matches.length) {
    hideRawTextUrls(messageEl, originalUrls, hiddenElements);
  }
  return hiddenElements;
}

function unhideElement(el: Element): void {
  if (el.hasAttribute(TEXT_WRAP_ATTR)) {
    const doc = el.ownerDocument;
    el.replaceWith(doc.createTextNode(el.textContent ?? ""));
    return;
  }
  el.classList.remove(HIDDEN_LINK_CLASS);
}

function restoreHiddenLinks(hiddenElements: readonly Element[]): void {
  for (const el of hiddenElements) {
    unhideElement(el);
  }
}

function createLinkDisclosure(
  doc: Document,
  matches: readonly ImageMatch[],
): HTMLElement {
  const wrapper = doc.createElement("div");
  wrapper.className = "imtw-links-disclosure";

  const count = matches.length;
  const showLabel =
    count === 1 ? "Показать ссылку" : `Показать ссылки (${count})`;
  const hideLabel = count === 1 ? "Скрыть ссылку" : "Скрыть ссылки";

  const toggle = doc.createElement("button");
  toggle.type = "button";
  toggle.className = "imtw-link-toggle";
  toggle.textContent = showLabel;
  toggle.setAttribute("aria-expanded", "false");

  const list = doc.createElement("div");
  list.className = "imtw-revealed-links";
  list.hidden = true;

  for (const match of matches) {
    const link = doc.createElement("a");
    link.className = "imtw-revealed-link";
    link.href = match.originalUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = match.originalUrl;
    list.appendChild(link);
  }

  toggle.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const isExpanded = !list.hidden;
    list.hidden = isExpanded;
    toggle.setAttribute("aria-expanded", String(!isExpanded));
    toggle.textContent = isExpanded ? showLabel : hideLabel;
  });

  wrapper.appendChild(toggle);
  wrapper.appendChild(list);
  return wrapper;
}

export function closeLightbox(doc: Document = document): void {
  if (activeLightboxCleanup) {
    activeLightboxCleanup();
    activeLightboxCleanup = null;
  }
  const existing = doc.getElementById(LIGHTBOX_ID);
  if (existing) {
    existing.remove();
  }
}

export function openLightbox(imageUrl: string, doc: Document = document): void {
  closeLightbox(doc);

  const backdrop = doc.createElement("div");
  backdrop.id = LIGHTBOX_ID;
  backdrop.className = "imtw-lightbox-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");

  const fullImg = doc.createElement("img");
  fullImg.className = "imtw-lightbox-image";
  fullImg.src = imageUrl;
  fullImg.alt = "Увеличенное изображение из чата";
  fullImg.decoding = "async";
  fullImg.referrerPolicy = "no-referrer";

  const openOriginal = doc.createElement("a");
  openOriginal.className = "imtw-lightbox-link";
  openOriginal.href = imageUrl;
  openOriginal.target = "_blank";
  openOriginal.rel = "noopener noreferrer";
  openOriginal.textContent = "Открыть оригинал";
  openOriginal.addEventListener("click", (event) => {
    event.stopPropagation();
  });

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      closeLightbox(doc);
    }
  };

  activeLightboxCleanup = () => {
    doc.removeEventListener("keydown", onKeyDown);
  };

  backdrop.addEventListener("click", () => {
    closeLightbox(doc);
  });

  doc.addEventListener("keydown", onKeyDown);
  backdrop.appendChild(fullImg);
  backdrop.appendChild(openOriginal);
  doc.body.appendChild(backdrop);
}

export function renderMessagePreviews(
  messageEl: Element,
  settings: ExtensionSettings,
): number {
  if (!settings.enabled || messageEl.getAttribute(PROCESSED_ATTR) === "1") {
    return 0;
  }

  messageEl.setAttribute(PROCESSED_ATTR, "1");

  const { candidates, hasUnlinkedTextUrl } = collectLinkCandidates(messageEl);
  if (candidates.length === 0) {
    return 0;
  }

  const matches = extractImageMatches(
    candidates,
    settings.allowAnimated,
    MAX_PREVIEWS_PER_MESSAGE,
  );
  if (matches.length === 0) {
    return 0;
  }

  const hiddenElements = settings.hideLinks
    ? hideMatchedLinks(
        messageEl,
        matches,
        settings.allowAnimated,
        hasUnlinkedTextUrl,
      )
    : [];

  const doc = messageEl.ownerDocument;
  const container = doc.createElement("div");
  container.className = settings.fitChatWidth
    ? `${PREVIEW_LIST_CLASS} ${PREVIEW_LIST_FULL_CLASS}`
    : PREVIEW_LIST_CLASS;

  let activeImages = matches.length;

  for (const match of matches) {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "imtw-preview-button";
    button.title = match.originalUrl;

    const img = doc.createElement("img");
    img.className = "imtw-preview-image";
    img.src = match.imageUrl;
    img.alt = "Изображение из ссылки в чате";
    img.loading = "lazy";
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";
    if (!settings.fitChatWidth) {
      img.style.maxWidth = `${settings.maxWidthPx}px`;
    }
    img.style.maxHeight = `${settings.maxHeightPx}px`;

    img.addEventListener("error", () => {
      button.remove();
      activeImages -= 1;
      if (activeImages <= 0) {
        container.remove();
        restoreHiddenLinks(hiddenElements);
      }
    });

    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      openLightbox(match.imageUrl, doc);
    });

    button.appendChild(img);
    container.appendChild(button);
  }

  if (settings.hideLinks && hiddenElements.length > 0) {
    container.appendChild(createLinkDisclosure(doc, matches));
  }

  messageEl.appendChild(container);
  return matches.length;
}

export function clearAllPreviews(root: ParentNode = document): void {
  const lists = root.querySelectorAll(`.${PREVIEW_LIST_CLASS}`);
  for (const list of lists) {
    list.remove();
  }
  const hiddenLinks = root.querySelectorAll(`.${HIDDEN_LINK_CLASS}`);
  for (const link of hiddenLinks) {
    unhideElement(link);
  }
  const processed = root.querySelectorAll(`[${PROCESSED_ATTR}]`);
  for (const el of processed) {
    el.removeAttribute(PROCESSED_ATTR);
  }
}
