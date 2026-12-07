import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FirefoxBidiSession, resolveFirefoxExecutable } from "./firefox-bidi";
import { MEDIA_URLS } from "./helpers";

const hasFirefox = Boolean(resolveFirefoxExecutable());

describe.skipIf(!hasFirefox)("Multi-platform E2E in Firefox", () => {
  let session: FirefoxBidiSession;

  beforeAll(async () => {
    session = await FirefoxBidiSession.launch();
  }, 30_000);

  afterAll(async () => {
    await session?.close();
  });

  it("Twitch: renders image & video previews, hides links, opens/closes lightbox, and restores broken links", async () => {
    const url = "https://www.twitch.tv/e2e_ff_channel";
    await session.setHtmlRoute(
      url,
      `<!doctype html>
      <html>
        <body>
          <div class="chat-scrollable-area__message-container" id="chat-root">
            <div class="chat-line__message" id="msg-initial">
              <a id="initial-link" href="${MEDIA_URLS.png}">${MEDIA_URLS.png}</a>
            </div>
            <div class="chat-line__message" id="msg-video">
              <a id="video-link" href="${MEDIA_URLS.mp4}">${MEDIA_URLS.mp4}</a>
            </div>
          </div>
        </body>
      </html>`,
    );

    const tab = await session.newTab();
    try {
      await session.navigate(tab, url);

      const initial = await session.waitFor<{
        hasImg: boolean;
        complete: boolean;
        naturalWidth: number;
        hasVideo: boolean;
        linkDisplay: string;
      }>(
        tab,
        `(() => {
          const img = document.querySelector("#msg-initial img.imtw-preview-image");
          const vid = document.querySelector("#msg-video video.imtw-preview-video");
          const lnk = document.querySelector("#initial-link");
          if (!img || !vid || !lnk || !img.complete || img.naturalWidth === 0) return null;
          return {
            hasImg: true,
            complete: img.complete,
            naturalWidth: img.naturalWidth,
            hasVideo: true,
            linkDisplay: getComputedStyle(lnk).display,
          };
        })()`,
      );
      expect(initial.hasImg).toBe(true);
      expect(initial.naturalWidth).toBeGreaterThan(0);
      expect(initial.hasVideo).toBe(true);
      expect(initial.linkDisplay).toBe("none");

      // Reveal link via corner toggle
      await session.evaluate(
        tab,
        `document.querySelector("#msg-initial button.imtw-link-toggle")?.click()`,
      );
      const revealedText = await session.waitFor<string>(
        tab,
        `(() => {
          const box = document.querySelector("#msg-initial .imtw-revealed-links");
          if (!box || box.hasAttribute("hidden")) return null;
          return box.querySelector("a.imtw-revealed-link")?.textContent ?? null;
        })()`,
      );
      expect(revealedText).toBe(MEDIA_URLS.png);

      // Open lightbox and close via backdrop click
      await session.evaluate(
        tab,
        `document.querySelector("#msg-initial button.imtw-preview-button")?.click()`,
      );
      const lbOpen = await session.waitFor<boolean>(
        tab,
        `Boolean(document.querySelector("#imtw-lightbox img.imtw-lightbox-image"))`,
      );
      expect(lbOpen).toBe(true);
      await session.evaluate(
        tab,
        `document.querySelector("#imtw-lightbox")?.click()`,
      );
      const lbClosed = await session.waitFor<boolean>(
        tab,
        `!document.querySelector("#imtw-lightbox")`,
      );
      expect(lbClosed).toBe(true);

      // Broken image via MutationObserver restores plain text
      await session.evaluate(
        tab,
        `(() => {
          const root = document.getElementById("chat-root");
          const msg = document.createElement("div");
          msg.className = "chat-line__message";
          msg.id = "msg-broken";
          msg.textContent = "check ${MEDIA_URLS.brokenPng} pls";
          root?.appendChild(msg);
        })()`,
      );
      const brokenText = await session.waitFor<string>(
        tab,
        `(() => {
          const msg = document.getElementById("msg-broken");
          if (!msg || msg.getAttribute("data-imtw-processed") !== "1") return null;
          if (msg.querySelector(".imtw-preview-list") || msg.querySelector(".imtw-link-hidden")) return null;
          return msg.textContent;
        })()`,
      );
      expect(brokenText).toContain(MEDIA_URLS.brokenPng);
    } finally {
      await session.closeTab(tab);
    }
  });

  it("Kick: renders previews inside [data-index] > div and hides links", async () => {
    const url = "https://kick.com/e2e_ff_channel";
    await session.setHtmlRoute(
      url,
      `<!doctype html>
      <html>
        <body>
          <div id="chatroom-messages">
            <div data-index="0">
              <div id="kick-msg">
                <a id="kick-link" href="${MEDIA_URLS.png}">${MEDIA_URLS.png}</a>
              </div>
            </div>
          </div>
        </body>
      </html>`,
    );

    const tab = await session.newTab();
    try {
      await session.navigate(tab, url);
      const ok = await session.waitFor<boolean>(
        tab,
        `(() => {
          const img = document.querySelector("#kick-msg img.imtw-preview-image");
          const lnk = document.querySelector("#kick-link");
          return Boolean(img && img.complete && img.naturalWidth > 0 && lnk && getComputedStyle(lnk).display === "none");
        })()`,
      );
      expect(ok).toBe(true);
    } finally {
      await session.closeTab(tab);
    }
  });

  it("YouTube Live: injects into #chatframe (all_frames) and unwraps youtube.com/redirect links", async () => {
    const watchUrl = "https://www.youtube.com/watch?v=e2e_ff";
    const chatUrl = "https://www.youtube.com/live_chat?v=e2e_ff";
    const redirectHref = `https://www.youtube.com/redirect?event=live_chat&q=${encodeURIComponent(MEDIA_URLS.png)}`;

    await session.setHtmlRoute(
      chatUrl,
      `<!doctype html>
      <html>
        <head>
          <style>
            yt-live-chat-text-message-renderer {
              display: flex;
              flex-wrap: nowrap;
            }
          </style>
        </head>
        <body>
          <yt-live-chat-item-list-renderer>
            <div id="items">
              <yt-live-chat-text-message-renderer id="yt-msg">
                <div id="content">
                  <span id="message">
                    <a id="yt-link" href="${redirectHref}">${MEDIA_URLS.png}</a>
                  </span>
                </div>
              </yt-live-chat-text-message-renderer>
            </div>
          </yt-live-chat-item-list-renderer>
        </body>
      </html>`,
    );
    await session.setHtmlRoute(
      watchUrl,
      `<!doctype html>
      <html>
        <body>
          <iframe id="chatframe" src="${chatUrl}"></iframe>
        </body>
      </html>`,
    );

    const tab = await session.newTab();
    try {
      await session.navigate(tab, watchUrl);
      const childContext = await session
        .waitFor<string | null>(
          tab,
          `Boolean(document.getElementById("chatframe"))`,
        )
        .then(() => session.getChildContext(tab));

      expect(childContext).toBeTruthy();
      const ok = await session.waitFor<boolean>(
        childContext as string,
        `(() => {
          const msg = document.querySelector("#yt-msg");
          const img = document.querySelector("#yt-msg img.imtw-preview-image");
          const lnk = document.querySelector("#yt-link");
          return Boolean(
            img &&
            img.complete &&
            img.naturalWidth > 0 &&
            lnk &&
            getComputedStyle(lnk).display === "none" &&
            msg &&
            getComputedStyle(msg).flexWrap === "wrap"
          );
        })()`,
      );
      expect(ok).toBe(true);
    } finally {
      await session.closeTab(tab);
    }
  });

  it("VK Video: renders previews in chat messages on vkvideo.ru", async () => {
    const url = "https://vkvideo.ru/video-1_1";
    await session.setHtmlRoute(
      url,
      `<!doctype html>
      <html>
        <body>
          <div data-test-id="chatContainer">
            <div data-test-id="ChatMessage:root" id="vk-msg">
              <a id="vk-link" href="${MEDIA_URLS.png}">${MEDIA_URLS.png}</a>
            </div>
          </div>
        </body>
      </html>`,
    );

    const tab = await session.newTab();
    try {
      await session.navigate(tab, url);
      const ok = await session.waitFor<boolean>(
        tab,
        `(() => {
          const img = document.querySelector("#vk-msg img.imtw-preview-image");
          const lnk = document.querySelector("#vk-link");
          return Boolean(img && img.complete && img.naturalWidth > 0 && lnk && getComputedStyle(lnk).display === "none");
        })()`,
      );
      expect(ok).toBe(true);
    } finally {
      await session.closeTab(tab);
    }
  });

  it("VK Video Live: renders previews in messages and keeps #chatPinned untouched", async () => {
    const url = "https://live.vkvideo.ru/e2e_ff_channel";
    await session.setHtmlRoute(
      url,
      `<!doctype html>
      <html>
        <body>
          <div data-test-id="chatContainer">
            <div id="chatPinned">
              <a id="pinned-link" href="${MEDIA_URLS.png}">${MEDIA_URLS.png}</a>
            </div>
            <div data-role="messageContainer" id="livevk-msg">
              <a id="livevk-link" href="${MEDIA_URLS.png}">${MEDIA_URLS.png}</a>
            </div>
          </div>
        </body>
      </html>`,
    );

    const tab = await session.newTab();
    try {
      await session.navigate(tab, url);
      const ok = await session.waitFor<boolean>(
        tab,
        `(() => {
          const img = document.querySelector("#livevk-msg img.imtw-preview-image");
          const lnk = document.querySelector("#livevk-link");
          const pinned = document.querySelector("#chatPinned .imtw-preview-image");
          return Boolean(img && img.complete && img.naturalWidth > 0 && lnk && getComputedStyle(lnk).display === "none" && !pinned);
        })()`,
      );
      expect(ok).toBe(true);
    } finally {
      await session.closeTab(tab);
    }
  });

  it("w.tv: renders previews inside [data-testid^='message-'] and hides links", async () => {
    const url = "https://w.tv/e2e_ff_channel";
    await session.setHtmlRoute(
      url,
      `<!doctype html>
      <html>
        <body>
          <div data-chat-scroll-container="true">
            <div data-testid="chat-message-container">
              <div data-testid="message-1" id="wtv-msg">
                <a id="wtv-link" href="${MEDIA_URLS.png}">${MEDIA_URLS.png}</a>
              </div>
            </div>
          </div>
        </body>
      </html>`,
    );

    const tab = await session.newTab();
    try {
      await session.navigate(tab, url);
      const ok = await session.waitFor<boolean>(
        tab,
        `(() => {
          const img = document.querySelector("#wtv-msg img.imtw-preview-image");
          const lnk = document.querySelector("#wtv-link");
          return Boolean(img && img.complete && img.naturalWidth > 0 && lnk && getComputedStyle(lnk).display === "none");
        })()`,
      );
      expect(ok).toBe(true);
    } finally {
      await session.closeTab(tab);
    }
  });
});
