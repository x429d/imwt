import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type ExtensionBrowserSession,
  launchExtensionBrowser,
  MEDIA_URLS,
  mountSitePage,
} from "./helpers";

const KICK_CHAT_HTML = `<!doctype html>
<html>
  <body>
    <div id="channel-chatroom">
      <div id="chatroom-messages" data-testid="chatroom-messages" style="height: 500px; overflow-y: auto;">
        <div class="no-scrollbar relative" style="height: 1200px;">
          <div data-index="0">
            <div class="group/message relative px-2">
              <div class="w-full break-words">
                <button type="button">streamer</button><span>: </span>
                <span><a id="kick-img-link" href="${MEDIA_URLS.png}">${MEDIA_URLS.png}</a></span>
              </div>
            </div>
          </div>
          <div data-index="1">
            <div class="group/message relative px-2">
              <div class="w-full break-words">
                <button type="button">viewer</button><span>: </span>
                <span id="kick-video-text">${MEDIA_URLS.mp4}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </body>
</html>`;

describe("Kick E2E in Helium", () => {
  let session: ExtensionBrowserSession;

  beforeAll(async () => {
    session = await launchExtensionBrowser();
  });

  afterAll(async () => {
    await session?.close();
  });

  it("renders previews, hides links, handles lightbox, mutations, and error fallback on kick.com", async () => {
    const page = await mountSitePage(
      session.context,
      "https://kick.com/e2e_streamer",
      KICK_CHAT_HTML,
    );

    try {
      await page.waitForSelector('[data-index="0"] .imtw-preview-image');
      await page.waitForSelector('[data-index="1"] .imtw-preview-video');

      const hiddenDisplay = await page
        .locator("#kick-img-link")
        .evaluate((el) => getComputedStyle(el).display);
      expect(hiddenDisplay).toBe("none");

      const loaded = await page
        .locator('[data-index="0"] img.imtw-preview-image')
        .evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        );
      expect(loaded).toBe(true);

      // Hover stage, reveal link, copy URL
      await page.locator('[data-index="0"] .imtw-preview-stage').hover();
      await page.locator('[data-index="0"] button.imtw-link-toggle').click();
      await page.waitForSelector(
        '[data-index="0"] .imtw-revealed-links:not([hidden])',
      );
      await page.locator('[data-index="0"] button.imtw-link-copy').click();
      await page.waitForSelector(
        '[data-index="0"] button.imtw-link-copy--copied',
      );
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        MEDIA_URLS.png,
      );

      // Lightbox open & Escape close
      await page.locator('[data-index="0"] button.imtw-preview-button').click();
      await page.waitForSelector("#imtw-lightbox img.imtw-lightbox-image");
      await page.keyboard.press("Escape");
      expect(await page.locator("#imtw-lightbox").count()).toBe(0);

      // Dynamic virtualized message + broken image restore
      await page.evaluate((brokenUrl) => {
        const list = document.querySelector("#chatroom-messages > div");
        const row = document.createElement("div");
        row.setAttribute("data-index", "2");
        const msg = document.createElement("div");
        msg.className = "group/message";
        msg.textContent = `oops ${brokenUrl}`;
        row.appendChild(msg);
        list?.appendChild(row);
      }, MEDIA_URLS.brokenPng);

      await page.waitForFunction(() => {
        const msg = document.querySelector('[data-index="2"] > div');
        return (
          msg?.getAttribute("data-imtw-processed") === "1" &&
          msg.querySelector(".imtw-preview-list") === null &&
          msg.querySelector(".imtw-link-hidden") === null
        );
      });

      // Wrapper unmount + remount (SPA navigation / chat toggle) re-attaches observer
      await page.evaluate((gifUrl) => {
        const root = document.getElementById("channel-chatroom");
        root?.replaceChildren();
        const chatroom = document.createElement("div");
        chatroom.id = "chatroom-messages";
        const inner = document.createElement("div");
        const row = document.createElement("div");
        row.setAttribute("data-index", "10");
        const msg = document.createElement("div");
        msg.className = "group/message";
        const a = document.createElement("a");
        a.href = gifUrl;
        a.textContent = gifUrl;
        msg.appendChild(a);
        row.appendChild(msg);
        inner.appendChild(row);
        chatroom.appendChild(inner);
        root?.appendChild(chatroom);
      }, MEDIA_URLS.gif);

      await page.waitForSelector('[data-index="10"] img.imtw-preview-image');
    } finally {
      await page.close();
    }
  });

  it("works on Kick popout chat URLs", async () => {
    const page = await mountSitePage(
      session.context,
      "https://kick.com/popout/e2e_streamer/chat",
      KICK_CHAT_HTML,
    );

    try {
      await page.waitForSelector('[data-index="0"] img.imtw-preview-image');
      await page.waitForSelector('[data-index="1"] video.imtw-preview-video');
    } finally {
      await page.close();
    }
  });
});
