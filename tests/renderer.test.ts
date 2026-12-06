import { describe, expect, it, vi } from "vitest";
import {
  clearAllPreviews,
  renderMessagePreviews,
} from "../src/content/renderer";
import { DEFAULT_SETTINGS } from "../src/core/settings";

describe("renderMessagePreviews", () => {
  it("hides linked URL by default, reveals it on toggle click, aligns to chat width, and opens lightbox", async () => {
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
    const copyBtn = msg.querySelector<HTMLButtonElement>(
      "button.imtw-link-copy",
    );
    const revealedList = msg.querySelector<HTMLElement>(".imtw-revealed-links");
    expect(toggle?.getAttribute("aria-label")).toBe("Show link");
    expect(toggle?.querySelector("svg.imtw-icon")).not.toBeNull();
    expect(copyBtn?.getAttribute("aria-label")).toBe("Copy link");
    expect(copyBtn?.querySelector("svg.imtw-icon")).not.toBeNull();
    expect(revealedList?.hidden).toBe(true);

    const actions = msg.querySelector<HTMLElement>(
      ".imtw-preview-stage .imtw-link-actions",
    );
    expect(actions).not.toBeNull();
    expect(actions?.classList.contains("imtw-link-actions--visible")).toBe(
      false,
    );

    toggle?.click();
    expect(toggle?.getAttribute("aria-label")).toBe("Hide link");
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    expect(actions?.classList.contains("imtw-link-actions--visible")).toBe(
      true,
    );
    expect(revealedList?.hidden).toBe(false);
    expect(
      revealedList?.querySelector<HTMLAnchorElement>("a.imtw-revealed-link")
        ?.href,
    ).toBe("https://i.imgur.com/demo.png");

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    copyBtn?.click();
    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("https://i.imgur.com/demo.png");
      expect(copyBtn?.classList.contains("imtw-link-copy--copied")).toBe(true);
    });

    // Re-running on same message must not duplicate previews
    expect(renderMessagePreviews(msg, DEFAULT_SETTINGS)).toBe(0);

    const button = msg.querySelector<HTMLButtonElement>(
      "button.imtw-preview-button",
    );
    expect(button?.title).toBe("");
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

  it("scrolls chat container to bottom on image load only when user was near bottom", () => {
    document.body.innerHTML = `
      <div id="scroller" style="overflow-y: auto;">
        <div class="chat-line__message">
          <a href="https://i.imgur.com/tall.png">https://i.imgur.com/tall.png</a>
        </div>
      </div>
    `;

    const scroller = document.getElementById("scroller");
    const msg = document.querySelector(".chat-line__message");
    expect(scroller).not.toBeNull();
    expect(msg).not.toBeNull();
    if (!scroller || !msg) return;

    let currentScrollHeight = 1000;
    Object.defineProperty(scroller, "clientHeight", {
      configurable: true,
      get: () => 500,
    });
    Object.defineProperty(scroller, "scrollHeight", {
      configurable: true,
      get: () => currentScrollHeight,
    });
    scroller.scrollTop = 500;

    renderMessagePreviews(msg, DEFAULT_SETTINGS);

    const button = msg.querySelector<HTMLButtonElement>(
      "button.imtw-preview-button",
    );
    const img = msg.querySelector<HTMLImageElement>("img.imtw-preview-image");
    expect(button).not.toBeNull();
    expect(img).not.toBeNull();
    if (!button || !img) return;

    Object.defineProperty(button, "offsetHeight", {
      configurable: true,
      get: () => 350,
    });

    // Simulate image expanding chat scrollHeight by 350px
    currentScrollHeight = 1350;
    img.dispatchEvent(new Event("load"));
    expect(scroller.scrollTop).toBe(1350);

    // If user scrolled up far from bottom, image load must not yank scroll
    scroller.scrollTop = 100;
    currentScrollHeight = 1700;
    img.dispatchEvent(new Event("load"));
    expect(scroller.scrollTop).toBe(100);
  });

  it("evicts oldest previews when exceeding MAX_ACTIVE_PREVIEWS and restores their links", () => {
    document.body.innerHTML = "";

    for (let i = 0; i < 42; i += 1) {
      const msg = document.createElement("div");
      msg.className = "chat-line__message";
      const a = document.createElement("a");
      a.href = `https://example.com/${i}.png`;
      a.textContent = a.href;
      msg.appendChild(a);
      document.body.appendChild(msg);
      renderMessagePreviews(msg, DEFAULT_SETTINGS);
    }

    const cards = document.querySelectorAll(".imtw-preview-card");
    expect(cards).toHaveLength(40);

    const messages = document.querySelectorAll(".chat-line__message");
    expect(
      messages[0]?.querySelector("a")?.classList.contains("imtw-link-hidden"),
    ).toBe(false);
    expect(
      messages[1]?.querySelector("a")?.classList.contains("imtw-link-hidden"),
    ).toBe(false);
    expect(
      messages[2]?.querySelector("a")?.classList.contains("imtw-link-hidden"),
    ).toBe(true);
  });

  it("renders once on nested VOD message selectors without duplicating previews", () => {
    document.body.innerHTML = `
      <div class="video-chat__message-list-wrapper">
        <ul>
          <li>
            <div class="vod-message" data-test-selector="message-layout">
              <div class="video-chat__message">
                <a href="https://i.imgur.com/vod-demo.png">https://i.imgur.com/vod-demo.png</a>
              </div>
            </div>
          </li>
        </ul>
      </div>
    `;

    const outer = document.querySelector(".vod-message");
    const inner = document.querySelector(".video-chat__message");
    expect(outer).not.toBeNull();
    expect(inner).not.toBeNull();
    if (!outer || !inner) return;

    expect(renderMessagePreviews(outer, DEFAULT_SETTINGS)).toBe(1);
    expect(renderMessagePreviews(inner, DEFAULT_SETTINGS)).toBe(0);
    expect(document.querySelectorAll(".imtw-preview-card")).toHaveLength(1);
  });

  it("allows re-processing a message if its image URL arrives in a second DOM hydration pass", () => {
    document.body.innerHTML = `
      <li class="vod-message">
        <span class="author">JiglioNero:</span>
      </li>
    `;

    const msg = document.querySelector(".vod-message");
    expect(msg).not.toBeNull();
    if (!msg) return;

    // First hydration pass has no link yet
    expect(renderMessagePreviews(msg, DEFAULT_SETTINGS)).toBe(0);

    // Second hydration pass adds plain-text Discord URL
    const textSpan = document.createElement("span");
    textSpan.textContent =
      "https://media.discordapp.net/attachments/1/2/pic.png?format=webp";
    msg.appendChild(textSpan);

    expect(renderMessagePreviews(msg, DEFAULT_SETTINGS)).toBe(1);
    expect(msg.querySelectorAll(".imtw-preview-card")).toHaveLength(1);
  });

  it("renders muted looping video preview for mp4 links, opens video lightbox, and restores link on error", () => {
    document.body.innerHTML = `
      <div class="chat-line__message">
        <a href="https://cdn.example.com/funny.mp4">https://cdn.example.com/funny.mp4</a>
      </div>
    `;

    const msg = document.querySelector(".chat-line__message");
    expect(msg).not.toBeNull();
    if (!msg) return;

    expect(renderMessagePreviews(msg, DEFAULT_SETTINGS)).toBe(1);

    const originalAnchor = msg.querySelector("a");
    expect(originalAnchor?.classList.contains("imtw-link-hidden")).toBe(true);

    const video = msg.querySelector<HTMLVideoElement>(
      "video.imtw-preview-video",
    );
    expect(video).not.toBeNull();
    expect(video?.src).toBe("https://cdn.example.com/funny.mp4");
    expect(video?.muted).toBe(true);
    expect(video?.loop).toBe(true);
    expect(video?.autoplay).toBe(true);
    expect(video?.playsInline).toBe(true);
    expect(video?.style.maxHeight).toBe(`${DEFAULT_SETTINGS.maxHeightPx}px`);

    const button = msg.querySelector<HTMLButtonElement>(
      "button.imtw-preview-button",
    );
    expect(button?.getAttribute("aria-label")).toBe("Open video");
    button?.click();

    const lightbox = document.getElementById("imtw-lightbox");
    const lightboxVideo = lightbox?.querySelector<HTMLVideoElement>(
      "video.imtw-lightbox-video",
    );
    expect(lightboxVideo).not.toBeNull();
    expect(lightboxVideo?.src).toBe("https://cdn.example.com/funny.mp4");
    expect(lightboxVideo?.controls).toBe(true);
    expect(lightboxVideo?.autoplay).toBe(true);
    expect(lightboxVideo?.loop).toBe(true);

    // Clicking inside the video element should not close the lightbox
    lightboxVideo?.click();
    expect(document.getElementById("imtw-lightbox")).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.getElementById("imtw-lightbox")).toBeNull();

    video?.dispatchEvent(new Event("error"));
    expect(msg.querySelector(".imtw-preview-list")).toBeNull();
    expect(originalAnchor?.classList.contains("imtw-link-hidden")).toBe(false);
  });

  it("skips mp4 previews when allowAnimated is false", () => {
    document.body.innerHTML = `
      <div class="chat-line__message">
        <a href="https://cdn.example.com/funny.mp4">https://cdn.example.com/funny.mp4</a>
      </div>
    `;

    const msg = document.querySelector(".chat-line__message");
    expect(msg).not.toBeNull();
    if (!msg) return;

    expect(
      renderMessagePreviews(msg, { ...DEFAULT_SETTINGS, allowAnimated: false }),
    ).toBe(0);
    expect(msg.querySelector("video.imtw-preview-video")).toBeNull();
    expect(msg.querySelector("a")?.classList.contains("imtw-link-hidden")).toBe(
      false,
    );
  });
});
