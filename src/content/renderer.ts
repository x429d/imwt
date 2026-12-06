import type { ExtensionSettings } from "../core/settings";
import {
  extractImageMatches,
  type ImageMatch,
  type MediaType,
  resolveImageUrl,
} from "../core/url-parser";
import { t } from "../shared/i18n";

const PROCESSED_ATTR = "data-imtw-processed";
const PREVIEW_LIST_CLASS = "imtw-preview-list";
const PREVIEW_LIST_FULL_CLASS = "imtw-preview-list--full";
const HIDDEN_LINK_CLASS = "imtw-link-hidden";
const TEXT_WRAP_ATTR = "data-imtw-text-wrap";
const LIGHTBOX_ID = "imtw-lightbox";
const MAX_PREVIEWS_PER_MESSAGE = 4;
const MAX_ACTIVE_PREVIEWS = 40;
const SCROLL_BOTTOM_TOLERANCE_PX = 120;

interface ActivePreviewEntry {
  card: HTMLElement;
  container: HTMLElement;
  hiddenElements: Element[];
}

const activePreviewsByDoc = new WeakMap<Document, ActivePreviewEntry[]>();

function releaseCardMedia(root: ParentNode): void {
  const images =
    root instanceof Element
      ? root.getElementsByTagName("img")
      : root.querySelectorAll("img");
  for (const img of images) {
    img.removeAttribute("src");
  }

  const videos =
    root instanceof Element
      ? root.getElementsByTagName("video")
      : root.querySelectorAll("video");
  for (const video of videos) {
    try {
      video.pause();
    } catch {
      // Ignore in environments without media playback support (e.g. jsdom)
    }
    video.removeAttribute("src");
    try {
      video.load();
    } catch {
      // Ignore in environments without media playback support (e.g. jsdom)
    }
  }
}

function getActiveEntries(doc: Document): ActivePreviewEntry[] {
  let entries = activePreviewsByDoc.get(doc);
  if (!entries) {
    entries = [];
    activePreviewsByDoc.set(doc, entries);
  }
  return entries;
}

function evictEntry(entry: ActivePreviewEntry): void {
  releaseCardMedia(entry.card);
  entry.card.remove();
  if (entry.container.childElementCount === 0) {
    entry.container.remove();
    restoreHiddenLinks(entry.hiddenElements);
  }
  entry.hiddenElements = [];
}

function pruneAndEnforceBudget(doc: Document, incomingCount: number): void {
  const entries = getActiveEntries(doc);
  let writeIdx = 0;

  for (const entry of entries) {
    if (entry.card.isConnected) {
      entries[writeIdx] = entry;
      writeIdx += 1;
    } else {
      releaseCardMedia(entry.card);
      entry.hiddenElements = [];
    }
  }
  entries.length = writeIdx;

  while (entries.length + incomingCount > MAX_ACTIVE_PREVIEWS) {
    const oldest = entries.shift();
    if (!oldest) {
      break;
    }
    evictEntry(oldest);
  }
}

let activeLightboxCleanup: (() => void) | null = null;

function findScrollContainer(el: Element): HTMLElement | null {
  const view = el.ownerDocument.defaultView;
  let current = el.parentElement;
  let depth = 0;

  while (current && current !== el.ownerDocument.body && depth < 12) {
    if (current.scrollHeight > current.clientHeight + 2) {
      const overflowY = view ? view.getComputedStyle(current).overflowY : "";
      if (
        overflowY === "auto" ||
        overflowY === "scroll" ||
        overflowY === "overlay"
      ) {
        return current;
      }
    }
    current = current.parentElement;
    depth += 1;
  }

  return null;
}

function getDistanceFromBottom(scroller: HTMLElement): number {
  return scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
}

function scrollToBottom(scroller: HTMLElement): void {
  scroller.scrollTop = scroller.scrollHeight;
}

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

const SVG_NS = "http://www.w3.org/2000/svg";

type SvgShapeSpec =
  | { tag: "path"; d: string }
  | {
      tag: "rect";
      x: string;
      y: string;
      width: string;
      height: string;
      rx: string;
    };

const LINK_ICON_SHAPES: readonly SvgShapeSpec[] = [
  {
    tag: "path",
    d: "M6.5 9.5a3.2 3.2 0 0 0 4.5 0l2-2a3.2 3.2 0 0 0-4.5-4.5l-1 1",
  },
  {
    tag: "path",
    d: "M9.5 6.5a3.2 3.2 0 0 0-4.5 0l-2 2a3.2 3.2 0 0 0 4.5 4.5l1-1",
  },
];

const COPY_ICON_SHAPES: readonly SvgShapeSpec[] = [
  { tag: "rect", x: "5.5", y: "5.5", width: "8", height: "8", rx: "1.5" },
  { tag: "path", d: "M3.5 10.5v-6a1.5 1.5 0 0 1 1.5-1.5h6" },
];

const CHECK_ICON_SHAPES: readonly SvgShapeSpec[] = [
  { tag: "path", d: "M3.5 8.5 6.5 11.5 12.5 4.5" },
];

function createSvgIcon(
  doc: Document,
  shapes: readonly SvgShapeSpec[],
): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.6");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("imtw-icon");

  for (const shape of shapes) {
    if (shape.tag === "path") {
      const path = doc.createElementNS(SVG_NS, "path");
      path.setAttribute("d", shape.d);
      svg.appendChild(path);
    } else {
      const rect = doc.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", shape.x);
      rect.setAttribute("y", shape.y);
      rect.setAttribute("width", shape.width);
      rect.setAttribute("height", shape.height);
      rect.setAttribute("rx", shape.rx);
      svg.appendChild(rect);
    }
  }

  return svg;
}

function replaceIcon(
  button: HTMLButtonElement,
  doc: Document,
  shapes: readonly SvgShapeSpec[],
): void {
  button.replaceChildren(createSvgIcon(doc, shapes));
}

async function copyText(text: string, doc: Document): Promise<boolean> {
  const clipboard = doc.defaultView?.navigator?.clipboard;
  if (clipboard?.writeText) {
    try {
      await clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  const textarea = doc.createElement("textarea");
  textarea.value = text;
  textarea.readOnly = true;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  doc.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = doc.execCommand("copy");
  } catch {
    copied = false;
  }
  textarea.remove();
  return copied;
}

interface CardOverlayControls {
  actions: HTMLElement;
  revealedLinks: HTMLElement;
}

function createCardLinkControls(
  doc: Document,
  match: ImageMatch,
): CardOverlayControls {
  const showLabel = t("showLink", "Show link");
  const hideLabel = t("hideLink", "Hide link");
  const copyLabel = t("copyLink", "Copy link");

  const actions = doc.createElement("div");
  actions.className = "imtw-link-actions";

  const toggle = doc.createElement("button");
  toggle.type = "button";
  toggle.className = "imtw-icon-button imtw-link-toggle";
  toggle.title = showLabel;
  toggle.setAttribute("aria-label", showLabel);
  toggle.setAttribute("aria-expanded", "false");
  toggle.appendChild(createSvgIcon(doc, LINK_ICON_SHAPES));

  const copyBtn = doc.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "imtw-icon-button imtw-link-copy";
  copyBtn.title = copyLabel;
  copyBtn.setAttribute("aria-label", copyLabel);
  copyBtn.appendChild(createSvgIcon(doc, COPY_ICON_SHAPES));

  const revealedLinks = doc.createElement("div");
  revealedLinks.className = "imtw-revealed-links";
  revealedLinks.hidden = true;

  const link = doc.createElement("a");
  link.className = "imtw-revealed-link";
  link.href = match.originalUrl;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = match.originalUrl;
  revealedLinks.appendChild(link);

  const syncActionsVisibility = (copied: boolean): void => {
    actions.classList.toggle(
      "imtw-link-actions--visible",
      !revealedLinks.hidden || copied,
    );
  };

  toggle.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const isExpanded = !revealedLinks.hidden;
    revealedLinks.hidden = isExpanded;
    const nextLabel = isExpanded ? showLabel : hideLabel;
    toggle.setAttribute("aria-expanded", String(!isExpanded));
    toggle.setAttribute("aria-label", nextLabel);
    toggle.title = nextLabel;
    toggle.classList.toggle("imtw-link-toggle--active", !isExpanded);
    syncActionsVisibility(copyBtn.classList.contains("imtw-link-copy--copied"));
  });

  let copyTimer: ReturnType<typeof setTimeout> | null = null;

  copyBtn.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    void copyText(match.originalUrl, doc).then((ok) => {
      if (!ok) {
        return;
      }
      if (copyTimer) {
        clearTimeout(copyTimer);
      }
      replaceIcon(copyBtn, doc, CHECK_ICON_SHAPES);
      copyBtn.classList.add("imtw-link-copy--copied");
      const copiedLabel = t("copied", "Copied");
      copyBtn.title = copiedLabel;
      copyBtn.setAttribute("aria-label", copiedLabel);
      syncActionsVisibility(true);

      copyTimer = setTimeout(() => {
        copyTimer = null;
        if (!copyBtn.isConnected) {
          return;
        }
        replaceIcon(copyBtn, doc, COPY_ICON_SHAPES);
        copyBtn.classList.remove("imtw-link-copy--copied");
        copyBtn.title = copyLabel;
        copyBtn.setAttribute("aria-label", copyLabel);
        syncActionsVisibility(false);
      }, 1500);
    });
  });

  actions.appendChild(toggle);
  actions.appendChild(copyBtn);
  return { actions, revealedLinks };
}

export function closeLightbox(doc: Document = document): void {
  if (activeLightboxCleanup) {
    activeLightboxCleanup();
    activeLightboxCleanup = null;
  }
  const existing = doc.getElementById(LIGHTBOX_ID);
  if (existing) {
    releaseCardMedia(existing);
    existing.remove();
  }
}

export function openLightbox(
  mediaUrl: string,
  doc: Document = document,
  mediaType: MediaType = "image",
): void {
  closeLightbox(doc);

  const backdrop = doc.createElement("div");
  backdrop.id = LIGHTBOX_ID;
  backdrop.className = "imtw-lightbox-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");

  let mediaEl: HTMLElement;
  if (mediaType === "video") {
    const fullVideo = doc.createElement("video");
    fullVideo.className = "imtw-lightbox-video";
    fullVideo.src = mediaUrl;
    fullVideo.controls = true;
    fullVideo.autoplay = true;
    fullVideo.loop = true;
    fullVideo.playsInline = true;
    fullVideo.addEventListener("click", (event) => {
      event.stopPropagation();
    });
    mediaEl = fullVideo;
  } else {
    const fullImg = doc.createElement("img");
    fullImg.className = "imtw-lightbox-image";
    fullImg.src = mediaUrl;
    fullImg.alt = t("lightboxImageAlt", "Enlarged chat image");
    fullImg.decoding = "async";
    fullImg.referrerPolicy = "no-referrer";
    mediaEl = fullImg;
  }

  const openOriginal = doc.createElement("a");
  openOriginal.className = "imtw-lightbox-link";
  openOriginal.href = mediaUrl;
  openOriginal.target = "_blank";
  openOriginal.rel = "noopener noreferrer";
  openOriginal.textContent = t("openOriginal", "Open original");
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
  backdrop.appendChild(mediaEl);
  backdrop.appendChild(openOriginal);
  doc.body.appendChild(backdrop);
}

function createPreviewMedia(
  doc: Document,
  match: ImageMatch,
  settings: ExtensionSettings,
  onMediaLoad: (mediaHeight: number) => void,
  onMediaError: () => void,
): HTMLElement {
  const applySizeConstraints = (el: HTMLElement): void => {
    if (!settings.fitChatWidth) {
      el.style.maxWidth = `${settings.maxWidthPx}px`;
    }
    el.style.maxHeight = `${settings.maxHeightPx}px`;
  };

  if (match.mediaType === "video") {
    const video = doc.createElement("video");
    video.className = "imtw-preview-video";
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute("muted", "");
    video.loop = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "metadata";
    applySizeConstraints(video);
    video.addEventListener("loadedmetadata", () => {
      onMediaLoad(video.videoHeight || 0);
    });
    video.addEventListener("error", onMediaError);
    video.src = match.imageUrl;
    return video;
  }

  const img = doc.createElement("img");
  img.className = "imtw-preview-image";
  img.alt = t("previewImageAlt", "Linked image in chat");
  img.loading = "lazy";
  img.decoding = "async";
  img.referrerPolicy = "no-referrer";
  applySizeConstraints(img);
  img.addEventListener("load", () => {
    onMediaLoad(img.height || 0);
  });
  img.addEventListener("error", onMediaError);
  img.src = match.imageUrl;
  return img;
}

export function renderMessagePreviews(
  messageEl: Element,
  settings: ExtensionSettings,
): number {
  if (
    !settings.enabled ||
    messageEl.getAttribute(PROCESSED_ATTR) === "1" ||
    messageEl.closest(`[${PROCESSED_ATTR}="1"]`) !== null ||
    messageEl.querySelector(`.${PREVIEW_LIST_CLASS}`) !== null
  ) {
    return 0;
  }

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

  messageEl.setAttribute(PROCESSED_ATTR, "1");

  const scrollerBefore = findScrollContainer(messageEl);
  const wasNearBottom =
    scrollerBefore === null ||
    getDistanceFromBottom(scrollerBefore) <= SCROLL_BOTTOM_TOLERANCE_PX;

  const hiddenElements = settings.hideLinks
    ? hideMatchedLinks(
        messageEl,
        matches,
        settings.allowAnimated,
        hasUnlinkedTextUrl,
      )
    : [];

  const doc = messageEl.ownerDocument;
  pruneAndEnforceBudget(doc, matches.length);
  const activeEntries = getActiveEntries(doc);

  const container = doc.createElement("div");
  container.className = settings.fitChatWidth
    ? `${PREVIEW_LIST_CLASS} ${PREVIEW_LIST_FULL_CLASS}`
    : PREVIEW_LIST_CLASS;

  let activeImages = matches.length;
  const showCornerControls = settings.hideLinks && hiddenElements.length > 0;

  for (const match of matches) {
    const card = doc.createElement("div");
    card.className = "imtw-preview-card";

    const stage = doc.createElement("div");
    stage.className = "imtw-preview-stage";

    const button = doc.createElement("button");
    button.type = "button";
    button.className = "imtw-preview-button";
    button.setAttribute(
      "aria-label",
      match.mediaType === "video"
        ? t("openVideo", "Open video")
        : t("openImage", "Open image"),
    );

    const mediaEl = createPreviewMedia(
      doc,
      match,
      settings,
      (mediaHeight) => {
        const scroller = findScrollContainer(messageEl);
        if (!scroller) {
          return;
        }
        const addedHeight =
          button.offsetHeight || card.offsetHeight || mediaHeight;
        const distanceBeforeLoad =
          getDistanceFromBottom(scroller) - addedHeight;
        if (distanceBeforeLoad <= SCROLL_BOTTOM_TOLERANCE_PX) {
          scrollToBottom(scroller);
        }
      },
      () => {
        releaseCardMedia(card);
        card.remove();
        activeImages -= 1;
        if (activeImages <= 0) {
          container.remove();
          restoreHiddenLinks(hiddenElements);
        }
      },
    );

    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      openLightbox(match.imageUrl, doc, match.mediaType);
    });

    button.appendChild(mediaEl);
    stage.appendChild(button);

    if (showCornerControls) {
      const { actions, revealedLinks } = createCardLinkControls(doc, match);
      stage.appendChild(actions);
      card.appendChild(stage);
      card.appendChild(revealedLinks);
    } else {
      card.appendChild(stage);
    }

    container.appendChild(card);
    activeEntries.push({ card, container, hiddenElements });
  }

  messageEl.appendChild(container);
  if (wasNearBottom && scrollerBefore) {
    scrollToBottom(scrollerBefore);
  }
  return matches.length;
}

export function clearAllPreviews(root: ParentNode = document): void {
  const doc = root instanceof Document ? root : root.ownerDocument;
  if (doc) {
    const entries = activePreviewsByDoc.get(doc);
    if (entries) {
      for (const entry of entries) {
        releaseCardMedia(entry.card);
        entry.hiddenElements = [];
      }
      activePreviewsByDoc.delete(doc);
    }
  }
  const lists = root.querySelectorAll(`.${PREVIEW_LIST_CLASS}`);
  for (const list of lists) {
    releaseCardMedia(list);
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
