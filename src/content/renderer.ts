import type { ExtensionSettings } from "../core/settings";
import { extractImageMatches } from "../core/url-parser";

const PROCESSED_ATTR = "data-imtw-processed";
const PREVIEW_LIST_CLASS = "imtw-preview-list";
const LIGHTBOX_ID = "imtw-lightbox";

function collectLinkCandidates(messageEl: Element): string[] {
  const candidates: string[] = [];
  const anchors = messageEl.querySelectorAll("a[href]");
  for (const anchor of anchors) {
    const href = anchor.getAttribute("href");
    if (href) {
      candidates.push(href);
    }
  }
  const text = messageEl.textContent ?? "";
  if (text.includes("https://")) {
    candidates.push(text);
  }
  return candidates;
}

export function closeLightbox(doc: Document = document): void {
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
  fullImg.referrerPolicy = "no-referrer";

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      closeLightbox(doc);
      doc.removeEventListener("keydown", onKeyDown);
    }
  };

  backdrop.addEventListener("click", () => {
    closeLightbox(doc);
    doc.removeEventListener("keydown", onKeyDown);
  });

  doc.addEventListener("keydown", onKeyDown);
  backdrop.appendChild(fullImg);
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

  const candidates = collectLinkCandidates(messageEl);
  const matches = extractImageMatches(candidates, settings.allowAnimated);
  if (matches.length === 0) {
    return 0;
  }

  const doc = messageEl.ownerDocument;
  const container = doc.createElement("div");
  container.className = PREVIEW_LIST_CLASS;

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
    img.style.maxWidth = `${settings.maxWidthPx}px`;
    img.style.maxHeight = `${settings.maxHeightPx}px`;

    img.addEventListener("error", () => {
      button.remove();
      if (container.childElementCount === 0) {
        container.remove();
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

  messageEl.appendChild(container);
  return matches.length;
}

export function clearAllPreviews(root: ParentNode = document): void {
  const lists = root.querySelectorAll(`.${PREVIEW_LIST_CLASS}`);
  for (const list of lists) {
    list.remove();
  }
  const processed = root.querySelectorAll(`[${PROCESSED_ATTR}]`);
  for (const el of processed) {
    el.removeAttribute(PROCESSED_ATTR);
  }
}
