import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type ExtensionBrowserSession,
  getExtensionId,
  launchExtensionBrowser,
  MEDIA_URLS,
  mountSitePage,
} from "./helpers";

describe("Twitch E2E in Helium", () => {
  let session: ExtensionBrowserSession;

  beforeAll(async () => {
    session = await launchExtensionBrowser();
  });

  afterAll(async () => {
    await session?.close();
  });

  it("injects content script & CSS, renders image/video previews, hides links, opens lightbox, reacts to mutations & popup settings", async () => {
    const page = await mountSitePage(
      session.context,
      "https://www.twitch.tv/e2e_channel",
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

    try {
      await page.waitForSelector("#msg-initial .imtw-preview-image");
      await page.waitForSelector("#msg-video .imtw-preview-video");

      // Verify content.css actually hid the original links in computed style
      const linkDisplay = await page
        .locator("#initial-link")
        .evaluate((el) => getComputedStyle(el).display);
      expect(linkDisplay).toBe("none");

      // Verify 1x1 PNG loaded with naturalWidth > 0
      const loaded = await page
        .locator("#msg-initial img.imtw-preview-image")
        .evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        );
      expect(loaded).toBe(true);

      // Hover preview stage to reveal corner actions, then reveal link and copy
      await page.locator("#msg-initial .imtw-preview-stage").hover();
      await page.locator("#msg-initial button.imtw-link-toggle").click();
      await page.waitForSelector(
        "#msg-initial .imtw-revealed-links:not([hidden])",
      );
      expect(
        await page.locator("#msg-initial a.imtw-revealed-link").textContent(),
      ).toBe(MEDIA_URLS.png);

      await page.locator("#msg-initial button.imtw-link-copy").click();
      await page.waitForSelector("#msg-initial button.imtw-link-copy--copied");
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      expect(copied).toBe(MEDIA_URLS.png);

      // Open and close lightbox via Escape
      await page.locator("#msg-initial button.imtw-preview-button").click();
      await page.waitForSelector("#imtw-lightbox img.imtw-lightbox-image");
      await page.keyboard.press("Escape");
      expect(await page.locator("#imtw-lightbox").count()).toBe(0);

      // Live MutationObserver: new plain-text broken image restores text on 404
      await page.evaluate((brokenUrl) => {
        const root = document.getElementById("chat-root");
        const msg = document.createElement("div");
        msg.className = "chat-line__message";
        msg.id = "msg-broken";
        msg.textContent = `check ${brokenUrl} pls`;
        root?.appendChild(msg);
      }, MEDIA_URLS.brokenPng);

      await page.waitForFunction(() => {
        const msg = document.getElementById("msg-broken");
        return (
          Boolean(msg) &&
          msg?.getAttribute("data-imtw-processed") === "1" &&
          msg.querySelector(".imtw-preview-list") === null &&
          msg.querySelector(".imtw-link-hidden") === null
        );
      });
      expect(await page.locator("#msg-broken").textContent()).toContain(
        MEDIA_URLS.brokenPng,
      );

      // Popup live settings toggle disables and re-enables previews without reload
      const extId = await getExtensionId(session.context);
      const popup = await session.context.newPage();
      await popup.goto(`chrome-extension://${extId}/src/popup/index.html`, {
        waitUntil: "domcontentloaded",
      });
      await popup.waitForSelector("#enabled");
      await popup.locator("#enabled").uncheck();

      await page.waitForFunction(
        () => document.querySelectorAll(".imtw-preview-list").length === 0,
      );
      expect(
        await page
          .locator("#initial-link")
          .evaluate((el) => getComputedStyle(el).display),
      ).not.toBe("none");

      await popup.locator("#enabled").check();
      await page.waitForSelector("#msg-initial .imtw-preview-image");
      await popup.close();
    } finally {
      await page.close();
    }
  });
});
