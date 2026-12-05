import { describe, expect, it } from "vitest";
import {
  clearAllPreviews,
  renderMessagePreviews,
} from "../src/content/renderer";
import { DEFAULT_SETTINGS } from "../src/core/settings";

describe("renderMessagePreviews", () => {
  it("hides linked URL by default, reveals it on toggle click, aligns to chat width, and opens lightbox", () => {
    document.body.innerHTML = `
      <div class="chat-line__message">
        <a href="https://i.imgur.com/demo.png">https://i.imgur.com/demo.png</a>
      </div>
    `;

    const msg = document.querySelector(".chat-line__message");
    expect(msg).not.toBeNull();
    if (!msg) return;

    const renderedCount = renderMessagePreviews(msg, DEFAULT_SETTINGS);
    expect(renderedCount).toBe(1);

    const originalAnchor = msg.querySelector("a");
    expect(originalAnchor?.classList.contains("imtw-link-hidden")).toBe(true);

    const list = msg.querySelector(".imtw-preview-list");
    expect(list?.classList.contains("imtw-preview-list--full")).toBe(true);

    const img = msg.querySelector<HTMLImageElement>("img.imtw-preview-image");
    expect(img?.src).toBe("https://i.imgur.com/demo.png");
    expect(img?.referrerPolicy).toBe("no-referrer");
    expect(img?.style.maxWidth).toBe("");
    expect(img?.style.maxHeight).toBe(`${DEFAULT_SETTINGS.maxHeightPx}px`);

    const toggle = msg.querySelector<HTMLButtonElement>(
      "button.imtw-link-toggle",
    );
    const revealedList = msg.querySelector<HTMLElement>(".imtw-revealed-links");
    expect(toggle?.textContent).toBe("Показать ссылку");
    expect(revealedList?.hidden).toBe(true);

    toggle?.click();
    expect(toggle?.textContent).toBe("Скрыть ссылку");
    expect(revealedList?.hidden).toBe(false);
    expect(
      revealedList?.querySelector<HTMLAnchorElement>("a.imtw-revealed-link")
        ?.href,
    ).toBe("https://i.imgur.com/demo.png");

    // Re-running on same message must not duplicate previews
    expect(renderMessagePreviews(msg, DEFAULT_SETTINGS)).toBe(0);

    const button = msg.querySelector<HTMLButtonElement>(
      "button.imtw-preview-button",
    );
    button?.click();
    expect(document.getElementById("imtw-lightbox")).not.toBeNull();

    clearAllPreviews(document);
    expect(msg.querySelector(".imtw-preview-list")).toBeNull();
    expect(originalAnchor?.classList.contains("imtw-link-hidden")).toBe(false);
  });

  it("restores hidden plain-text URL if image fails to load", () => {
    document.body.innerHTML = `
      <div class="chat-line__message">
        глянь https://example.com/broken.png ок?
      </div>
    `;

    const msg = document.querySelector(".chat-line__message");
    expect(msg).not.toBeNull();
    if (!msg) return;

    expect(renderMessagePreviews(msg, DEFAULT_SETTINGS)).toBe(1);
    expect(msg.querySelector(".imtw-link-hidden")?.textContent).toBe(
      "https://example.com/broken.png",
    );

    const img = msg.querySelector<HTMLImageElement>("img.imtw-preview-image");
    img?.dispatchEvent(new Event("error"));

    expect(msg.querySelector(".imtw-preview-list")).toBeNull();
    expect(msg.querySelector(".imtw-link-hidden")).toBeNull();
    expect(msg.textContent).toContain("https://example.com/broken.png");
  });

  it("keeps link visible and applies maxWidthPx when hideLinks and fitChatWidth are disabled", () => {
    document.body.innerHTML = `
      <div class="chat-line__message">
        <a href="https://i.imgur.com/demo.png">https://i.imgur.com/demo.png</a>
      </div>
    `;

    const msg = document.querySelector(".chat-line__message");
    expect(msg).not.toBeNull();
    if (!msg) return;

    renderMessagePreviews(msg, {
      ...DEFAULT_SETTINGS,
      hideLinks: false,
      fitChatWidth: false,
      maxWidthPx: 240,
      maxHeightPx: 200,
    });

    expect(msg.querySelector("a")?.classList.contains("imtw-link-hidden")).toBe(
      false,
    );
    expect(msg.querySelector("button.imtw-link-toggle")).toBeNull();
    expect(
      msg
        .querySelector(".imtw-preview-list")
        ?.classList.contains("imtw-preview-list--full"),
    ).toBe(false);

    const img = msg.querySelector<HTMLImageElement>("img.imtw-preview-image");
    expect(img?.style.maxWidth).toBe("240px");
    expect(img?.style.maxHeight).toBe("200px");
  });

  it("caps previews per message to 4 and cleans up lightbox on Escape", () => {
    document.body.innerHTML = `
      <div class="chat-line__message">
        <a href="https://a.com/1.png">1</a>
        <a href="https://a.com/2.png">2</a>
        <a href="https://a.com/3.png">3</a>
        <a href="https://a.com/4.png">4</a>
        <a href="https://a.com/5.png">5</a>
      </div>
    `;

    const msg = document.querySelector(".chat-line__message");
    expect(msg).not.toBeNull();
    if (!msg) return;

    expect(renderMessagePreviews(msg, DEFAULT_SETTINGS)).toBe(4);
    expect(msg.querySelectorAll("img.imtw-preview-image")).toHaveLength(4);

    msg.querySelector<HTMLButtonElement>("button.imtw-preview-button")?.click();
    expect(document.getElementById("imtw-lightbox")).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.getElementById("imtw-lightbox")).toBeNull();
  });
});
