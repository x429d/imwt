import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type ExtensionBrowserSession,
  launchExtensionBrowser,
  MEDIA_URLS,
  mountSitePage,
} from "./helpers";

const VK_VIDEO_LIVE_HTML = `<!doctype html>
<html>
  <body>
    <section class="Page__chatWrapper--BuLXR">
      <div class="Chat-scss--module__root___KcM2G desktop">
        <div class="Chat-scss--module__chat___Xy3xG" data-test-id="chatContainer">
          <div class="ChatBoxBase-scss--module__wrapper___uNlVM">
            <div
              class="ChatBoxBase-scss--module__root___kIW-p textSizeNormal"
              style="height: 500px; overflow-y: auto;"
            >
              <div id="vkvideo-msg-list">
                <div
                  class="ChatMessage-scss--module__root___QCsxu"
                  data-test-id="ChatMessage:root"
                  data-role="messageContainer"
                  data-message-id="101"
                >
                  <div class="ChatMessage-scss--module__message___tmziE">
                    <div class="ChatMessage-scss--module__publishTime___knUha">09:48</div>
                    <div data-role="messageMainContent">
                      <div data-role="messageAuthor" data-test-id="ChatMessage:author">
                        <span>Viewer One:</span>
                      </div>
                      <span data-role="markup">
                        <a id="vkvideo-img-link" href="${MEDIA_URLS.png}" target="_blank" rel="noopener noreferrer">${MEDIA_URLS.png}</a>
                      </span>
                    </div>
                  </div>
                </div>
                <div
                  class="ChatMessage-scss--module__root___QCsxu"
                  data-test-id="ChatMessage:root"
                  data-role="messageContainer"
                  data-message-id="102"
                >
                  <div class="ChatMessage-scss--module__message___tmziE">
                    <div data-role="messageMainContent">
                      <div data-role="messageAuthor" data-test-id="ChatMessage:author">
                        <span>Viewer Two:</span>
                      </div>
                      <span data-role="markup">${MEDIA_URLS.mp4}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </body>
</html>`;

describe("VK Video (vkvideo.ru) E2E in Helium", () => {
  let session: ExtensionBrowserSession;

  beforeAll(async () => {
    session = await launchExtensionBrowser();
  });

  afterAll(async () => {
    await session?.close();
  });

  it("renders previews, hides links, opens lightbox, handles mutations & broken links on vkvideo.ru", async () => {
    const page = await mountSitePage(
      session.context,
      "https://vkvideo.ru/live-227371906_456239577",
      VK_VIDEO_LIVE_HTML,
    );

    try {
      await page.waitForSelector('[data-message-id="101"] .imtw-preview-image');
      await page.waitForSelector('[data-message-id="102"] .imtw-preview-video');

      const linkDisplay = await page
        .locator("#vkvideo-img-link")
        .evaluate((el) => getComputedStyle(el).display);
      expect(linkDisplay).toBe("none");

      const loaded = await page
        .locator('[data-message-id="101"] img.imtw-preview-image')
        .evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        );
      expect(loaded).toBe(true);

      // Hover stage, reveal link, copy URL
      await page.locator('[data-message-id="101"] .imtw-preview-stage').hover();
      await page
        .locator('[data-message-id="101"] button.imtw-link-toggle')
        .click();
      await page.waitForSelector(
        '[data-message-id="101"] .imtw-revealed-links:not([hidden])',
      );
      await page
        .locator('[data-message-id="101"] button.imtw-link-copy')
        .click();
      await page.waitForSelector(
        '[data-message-id="101"] button.imtw-link-copy--copied',
      );
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        MEDIA_URLS.png,
      );

      // Lightbox open & Escape close
      await page
        .locator('[data-message-id="101"] button.imtw-preview-button')
        .click();
      await page.waitForSelector("#imtw-lightbox img.imtw-lightbox-image");
      await page.keyboard.press("Escape");
      expect(await page.locator("#imtw-lightbox").count()).toBe(0);

      // Dynamic message with broken image restores plain-text URL
      await page.evaluate((brokenUrl) => {
        const list = document.getElementById("vkvideo-msg-list");
        const msg = document.createElement("div");
        msg.setAttribute("data-test-id", "ChatMessage:root");
        msg.setAttribute("data-role", "messageContainer");
        msg.setAttribute("data-message-id", "103");
        const markup = document.createElement("span");
        markup.setAttribute("data-role", "markup");
        markup.textContent = `смотри ${brokenUrl}`;
        msg.appendChild(markup);
        list?.appendChild(msg);
      }, MEDIA_URLS.brokenPng);

      await page.waitForFunction(() => {
        const msg = document.querySelector('[data-message-id="103"]');
        return (
          msg?.getAttribute("data-imtw-processed") === "1" &&
          msg.querySelector(".imtw-preview-list") === null &&
          msg.querySelector(".imtw-link-hidden") === null
        );
      });
      expect(
        await page.locator('[data-message-id="103"]').textContent(),
      ).toContain(MEDIA_URLS.brokenPng);
    } finally {
      await page.close();
    }
  });

  it("attaches once ChatSkeleton hydrates into chatContainer on vkvideo.ru", async () => {
    const page = await mountSitePage(
      session.context,
      "https://vkvideo.ru/live-79859892_456239335",
      `<!doctype html>
      <html>
        <body>
          <section class="Page__chatWrapper--BuLXR">
            <div class="ChatSkeleton__messageBox--esyim">loading...</div>
          </section>
        </body>
      </html>`,
    );

    try {
      await page.evaluate((gifUrl) => {
        const wrapper = document.querySelector(".Page__chatWrapper--BuLXR");
        wrapper?.replaceChildren();
        const chatContainer = document.createElement("div");
        chatContainer.setAttribute("data-test-id", "chatContainer");
        const msg = document.createElement("div");
        msg.setAttribute("data-test-id", "ChatMessage:root");
        msg.setAttribute("data-role", "messageContainer");
        msg.setAttribute("data-message-id", "201");
        const a = document.createElement("a");
        a.href = gifUrl;
        a.textContent = gifUrl;
        msg.appendChild(a);
        chatContainer.appendChild(msg);
        wrapper?.appendChild(chatContainer);
      }, MEDIA_URLS.gif);

      await page.waitForSelector(
        '[data-message-id="201"] img.imtw-preview-image',
      );
    } finally {
      await page.close();
    }
  });
});
