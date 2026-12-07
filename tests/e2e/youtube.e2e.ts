import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type ExtensionBrowserSession,
  launchExtensionBrowser,
  MEDIA_URLS,
  mockMediaRoutes,
  mountSitePage,
} from "./helpers";

const WATCH_URL = "https://www.youtube.com/watch?v=demoLive123";
const CHAT_FRAME_URL =
  "https://www.youtube.com/live_chat?continuation=demoLive123";
const REPLAY_POPOUT_URL =
  "https://www.youtube.com/live_chat_replay?continuation=replay123&is_popout=1";

function youtubeRedirectUrl(targetUrl: string): string {
  return `https://www.youtube.com/redirect?event=live_chat&redir_token=demoToken&q=${encodeURIComponent(targetUrl)}`;
}

const YOUTUBE_WATCH_HTML = `<!doctype html>
<html>
  <body>
    <ytd-watch-flexy>
      <div id="secondary">
        <ytd-live-chat-frame id="chat">
          <iframe id="chatframe" src="${CHAT_FRAME_URL}" style="width: 400px; height: 540px; border: 0;"></iframe>
        </ytd-live-chat-frame>
      </div>
    </ytd-watch-flexy>
  </body>
</html>`;

const YOUTUBE_CHAT_HTML = `<!doctype html>
<html>
  <head>
    <style>
      body { margin: 0; font-family: sans-serif; }
      #item-scroller { height: 480px; overflow-y: scroll; }
      yt-live-chat-text-message-renderer {
        display: flex;
        flex-direction: row;
        flex-wrap: nowrap;
        align-items: flex-start;
        position: relative;
        padding: 4px 24px;
        width: 346px;
      }
      yt-img-shadow#author-photo {
        display: block;
        flex: none;
        width: 24px;
        height: 24px;
        margin-right: 16px;
      }
      #content {
        display: block;
      }
    </style>
  </head>
  <body>
    <yt-live-chat-app>
      <yt-live-chat-renderer>
        <div id="contents">
          <tp-yt-iron-pages id="content-pages">
            <div id="chat-messages">
              <div id="contents">
                <div id="chat">
                  <div id="item-list">
                    <yt-live-chat-item-list-renderer id="live-chat-item-list-panel">
                      <yt-live-chat-banner-manager>
                        <div>
                          <a id="yt-banner-link" href="${youtubeRedirectUrl(MEDIA_URLS.png)}">pinned</a>
                        </div>
                      </yt-live-chat-banner-manager>
                      <div id="contents">
                        <div id="item-scroller">
                          <div id="item-offset">
                            <div id="items">
                              <yt-live-chat-text-message-renderer id="yt-msg-1">
                                <yt-img-shadow id="author-photo"></yt-img-shadow>
                                <div id="content">
                                  <span id="author-name">@ViewerOne</span>
                                  <span id="message-container">
                                    <span id="message">
                                      look at this super long comment text before the link
                                      <a id="yt-redirect-link" href="${youtubeRedirectUrl(MEDIA_URLS.png)}" target="_blank" rel="nofollow">https://cdn.e2e.test/pi...</a>
                                    </span>
                                  </span>
                                </div>
                              </yt-live-chat-text-message-renderer>
                              <yt-live-chat-paid-message-renderer id="yt-msg-2">
                                <div id="card">
                                  <div id="content">
                                    <div id="message">clip ${MEDIA_URLS.mp4}</div>
                                  </div>
                                </div>
                              </yt-live-chat-paid-message-renderer>
                            </div>
                          </div>
                        </div>
                      </div>
                    </yt-live-chat-item-list-renderer>
                  </div>
                </div>
              </div>
            </div>
          </tp-yt-iron-pages>
        </div>
      </yt-live-chat-renderer>
    </yt-live-chat-app>
  </body>
</html>`;

describe("YouTube Live Chat E2E in Helium", () => {
  let session: ExtensionBrowserSession;

  beforeAll(async () => {
    session = await launchExtensionBrowser();
  });

  afterAll(async () => {
    await session?.close();
  });

  it("injects into watch #chatframe, unwraps youtube.com/redirect links, keeps flex row intact, and opens lightbox", async () => {
    const page = await session.context.newPage();
    page.setDefaultTimeout(10_000);
    await mockMediaRoutes(page);
    await page.route(WATCH_URL, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/html; charset=utf-8",
        body: YOUTUBE_WATCH_HTML,
      });
    });
    await page.route(`${CHAT_FRAME_URL}*`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/html; charset=utf-8",
        body: YOUTUBE_CHAT_HTML,
      });
    });

    try {
      await page.goto(WATCH_URL, { waitUntil: "domcontentloaded" });
      const chatFrame = page.frameLocator("#chatframe");

      await chatFrame
        .locator("#yt-msg-1 img.imtw-preview-image")
        .waitFor({ state: "visible" });
      await chatFrame
        .locator("#yt-msg-2 video.imtw-preview-video")
        .waitFor({ state: "visible" });

      // Top watch document should stay untouched; only #chatframe matches /live_chat*
      expect(await page.locator(".imtw-preview-list").count()).toBe(0);

      // Pinned banner outside #items must remain untouched
      expect(
        await chatFrame
          .locator("yt-live-chat-banner-manager .imtw-preview-list")
          .count(),
      ).toBe(0);
      expect(
        await chatFrame
          .locator("#yt-banner-link")
          .evaluate((el) => getComputedStyle(el).display),
      ).not.toBe("none");

      // Redirect anchor inside message is hidden and image loaded cleanly
      const linkDisplay = await chatFrame
        .locator("#yt-redirect-link")
        .evaluate((el) => getComputedStyle(el).display);
      expect(linkDisplay).toBe("none");

      const loaded = await chatFrame
        .locator("#yt-msg-1 img.imtw-preview-image")
        .evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        );
      expect(loaded).toBe(true);

      // Author avatar + #content stay on row 1 while preview list wraps cleanly onto row 2
      const layout = await chatFrame.locator("#yt-msg-1").evaluate((msg) => {
        const photo = msg.querySelector("#author-photo");
        const content = msg.querySelector("#content");
        const list = msg.querySelector(".imtw-preview-list");
        if (!photo || !content || !list) {
          throw new Error("Missing YouTube message layout nodes");
        }
        const pRect = photo.getBoundingClientRect();
        const cRect = content.getBoundingClientRect();
        const lRect = list.getBoundingClientRect();
        return {
          photoTop: pRect.top,
          contentTop: cRect.top,
          contentBottom: cRect.bottom,
          listTop: lRect.top,
        };
      });
      expect(Math.abs(layout.photoTop - layout.contentTop)).toBeLessThan(8);
      expect(layout.listTop).toBeGreaterThanOrEqual(layout.contentBottom);

      // Hover stage -> Show link reveals unwrapped target URL & Copy copies unwrapped target URL
      await chatFrame.locator("#yt-msg-1 .imtw-preview-stage").hover();
      await chatFrame.locator("#yt-msg-1 button.imtw-link-toggle").click();
      await chatFrame
        .locator("#yt-msg-1 .imtw-revealed-links:not([hidden])")
        .waitFor({ state: "visible" });
      expect(
        await chatFrame
          .locator("#yt-msg-1 a.imtw-revealed-link")
          .getAttribute("href"),
      ).toBe(MEDIA_URLS.png);

      await chatFrame.locator("#yt-msg-1 button.imtw-link-copy").click();
      await chatFrame
        .locator("#yt-msg-1 button.imtw-link-copy--copied")
        .waitFor({ state: "attached" });
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        MEDIA_URLS.png,
      );

      // Lightbox opens inside chatframe and closes on Escape / backdrop click
      await chatFrame.locator("#yt-msg-1 button.imtw-preview-button").click();
      await chatFrame
        .locator("#imtw-lightbox img.imtw-lightbox-image")
        .waitFor({ state: "visible" });
      await page.keyboard.press("Escape");
      expect(await chatFrame.locator("#imtw-lightbox").count()).toBe(0);

      await chatFrame.locator("#yt-msg-1 button.imtw-preview-button").click();
      await chatFrame
        .locator("#imtw-lightbox img.imtw-lightbox-image")
        .waitFor({ state: "visible" });
      await chatFrame
        .locator("#imtw-lightbox")
        .click({ position: { x: 8, y: 8 } });
      expect(await chatFrame.locator("#imtw-lightbox").count()).toBe(0);

      // Dynamic broken URL message restores raw link after image error
      await chatFrame.locator("#items").evaluate((items, brokenUrl) => {
        const msg = document.createElement(
          "yt-live-chat-text-message-renderer",
        );
        msg.id = "yt-msg-3";
        const content = document.createElement("div");
        content.id = "content";
        const span = document.createElement("span");
        span.id = "message";
        span.textContent = `bad ${brokenUrl}`;
        content.appendChild(span);
        msg.appendChild(content);
        items.appendChild(msg);
      }, MEDIA_URLS.brokenPng);

      await page.waitForFunction(() => {
        const frame = document.querySelector<HTMLIFrameElement>("#chatframe");
        const doc = frame?.contentDocument;
        const msg = doc?.getElementById("yt-msg-3");
        return (
          msg?.getAttribute("data-imtw-processed") === "1" &&
          msg.querySelector(".imtw-preview-list") === null &&
          msg.querySelector(".imtw-link-hidden") === null
        );
      });
    } finally {
      await page.close();
    }
  });

  it("works on live_chat_replay popout pages and re-attaches when #items remounts", async () => {
    const page = await mountSitePage(
      session.context,
      REPLAY_POPOUT_URL,
      YOUTUBE_CHAT_HTML,
    );

    try {
      await page.waitForSelector("#yt-msg-1 img.imtw-preview-image");

      // Simulate switching between Top chat and Live chat (replacing item-list panel)
      await page.evaluate((gifUrl) => {
        const itemListWrapper = document.getElementById("item-list");
        itemListWrapper?.replaceChildren();
        const panel = document.createElement("yt-live-chat-item-list-renderer");
        panel.id = "live-chat-item-list-panel";
        const items = document.createElement("div");
        items.id = "items";
        const msg = document.createElement(
          "yt-live-chat-membership-item-renderer",
        );
        msg.id = "yt-msg-4";
        const a = document.createElement("a");
        a.href = gifUrl;
        a.textContent = gifUrl;
        msg.appendChild(a);
        items.appendChild(msg);
        panel.appendChild(items);
        itemListWrapper?.appendChild(panel);
      }, MEDIA_URLS.gif);

      await page.waitForSelector("#yt-msg-4 img.imtw-preview-image");
    } finally {
      await page.close();
    }
  });
});
