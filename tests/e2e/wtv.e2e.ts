import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type ExtensionBrowserSession,
  launchExtensionBrowser,
  MEDIA_URLS,
  mountSitePage,
} from "./helpers";

const WTV_CHAT_HTML = `<!doctype html>
<html>
  <body>
    <div data-testid="stream-desktop-chat-target">
      <div class="flex h-full min-w-0 grow flex-col">
        <div
          class="u-virtualization-list overscroll-none pr-2"
          data-testid="virtualization-list"
          data-chat-scroll-container=""
          style="height: 500px; overflow-y: auto;"
        >
          <div class="u-virtualization-list__wrapper" data-testid="virtualization-list-wrapper">
            <div class="u-virtualization-item" data-testid="virtualization-item">
              <div class="py-0.5">
                <div class="group flex gap-2 rounded-xl p-2" data-testid="chat-message-container">
                  <time datetime="2026-12-06T22:32:47.554Z" data-testid="chat-message-time">01:32</time>
                  <div class="flex min-w-0 flex-1 flex-col gap-1">
                    <div data-testid="message-0" class="relative z-0 min-h-6 w-full">
                      <span class="w-full">
                        <a href="/dolgonosik_"><span>dolgonosik_: </span></a>
                        <span><a id="wtv-img-link" href="${MEDIA_URLS.png}">${MEDIA_URLS.png}</a></span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div class="u-virtualization-item" data-testid="virtualization-item">
              <div class="py-0.5">
                <div class="group flex gap-2 rounded-xl p-2" data-testid="chat-message-container">
                  <time datetime="2026-12-06T22:33:10.000Z" data-testid="chat-message-time">01:33</time>
                  <div class="flex min-w-0 flex-1 flex-col gap-1">
                    <div data-testid="message-1" class="relative z-0 min-h-6 w-full">
                      <span class="w-full">
                        <a href="/viewer"><span>viewer: </span></a>
                        <span><a id="wtv-video-link" href="${MEDIA_URLS.mp4}">${MEDIA_URLS.mp4}</a></span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div data-testid="stream-mobile-chat-target"></div>
  </body>
</html>`;

describe("w.tv E2E in Helium", () => {
  let session: ExtensionBrowserSession;

  beforeAll(async () => {
    session = await launchExtensionBrowser();
  });

  afterAll(async () => {
    await session?.close();
  });

  it("renders previews, hides links, opens lightbox, and restores broken links on w.tv", async () => {
    const page = await mountSitePage(
      session.context,
      "https://w.tv/ncs",
      WTV_CHAT_HTML,
    );

    try {
      await page.waitForSelector(
        '[data-testid="message-0"] .imtw-preview-image',
      );
      await page.waitForSelector(
        '[data-testid="message-1"] .imtw-preview-video',
      );

      // Author profile link stays visible while image link is hidden
      const authorDisplay = await page
        .locator('[data-testid="message-0"] a[href="/dolgonosik_"]')
        .evaluate((el) => getComputedStyle(el).display);
      expect(authorDisplay).not.toBe("none");

      const linkDisplay = await page
        .locator("#wtv-img-link")
        .evaluate((el) => getComputedStyle(el).display);
      expect(linkDisplay).toBe("none");

      const loaded = await page
        .locator('[data-testid="message-0"] img.imtw-preview-image')
        .evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        );
      expect(loaded).toBe(true);

      // Hover stage, reveal link, copy URL
      await page
        .locator('[data-testid="message-0"] .imtw-preview-stage')
        .hover();
      await page
        .locator('[data-testid="message-0"] button.imtw-link-toggle')
        .click();
      await page.waitForSelector(
        '[data-testid="message-0"] .imtw-revealed-links:not([hidden])',
      );
      await page
        .locator('[data-testid="message-0"] button.imtw-link-copy')
        .click();
      await page.waitForSelector(
        '[data-testid="message-0"] button.imtw-link-copy--copied',
      );
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        MEDIA_URLS.png,
      );

      // Lightbox open & Escape close
      await page
        .locator('[data-testid="message-0"] button.imtw-preview-button')
        .click();
      await page.waitForSelector("#imtw-lightbox img.imtw-lightbox-image");
      await page.keyboard.press("Escape");
      expect(await page.locator("#imtw-lightbox").count()).toBe(0);

      // Dynamic message with broken image restores original anchor
      await page.evaluate((brokenUrl) => {
        const wrapper = document.querySelector(
          '[data-testid="virtualization-list-wrapper"]',
        );
        const item = document.createElement("div");
        item.setAttribute("data-testid", "virtualization-item");
        const container = document.createElement("div");
        container.setAttribute("data-testid", "chat-message-container");
        const msg = document.createElement("div");
        msg.setAttribute("data-testid", "message-2");
        const a = document.createElement("a");
        a.id = "wtv-broken-link";
        a.href = brokenUrl;
        a.textContent = brokenUrl;
        msg.appendChild(a);
        container.appendChild(msg);
        item.appendChild(container);
        wrapper?.appendChild(item);
      }, MEDIA_URLS.brokenPng);

      await page.waitForFunction(() => {
        const msg = document.querySelector('[data-testid="message-2"]');
        const link = document.getElementById("wtv-broken-link");
        return (
          msg?.getAttribute("data-imtw-processed") === "1" &&
          msg.querySelector(".imtw-preview-list") === null &&
          link !== null &&
          getComputedStyle(link).display !== "none"
        );
      });
    } finally {
      await page.close();
    }
  });

  it("attaches when w.tv transitions from empty chat state and when moving between desktop/mobile targets", async () => {
    const page = await mountSitePage(
      session.context,
      "https://w.tv/urlocalguru",
      `<!doctype html>
      <html>
        <body>
          <div data-testid="stream-desktop-chat-target">
            <div data-testid="chat-empty-state">Your message will be the first</div>
          </div>
          <div data-testid="stream-mobile-chat-target"></div>
        </body>
      </html>`,
    );

    try {
      // Transition from empty state to populated virtualization-list
      await page.evaluate((pngUrl) => {
        const desktop = document.querySelector(
          '[data-testid="stream-desktop-chat-target"]',
        );
        desktop?.replaceChildren();
        const list = document.createElement("div");
        list.setAttribute("data-chat-scroll-container", "");
        list.setAttribute("data-testid", "virtualization-list");
        const row = document.createElement("div");
        row.setAttribute("data-testid", "chat-message-container");
        const msg = document.createElement("div");
        msg.setAttribute("data-testid", "message-0");
        const a = document.createElement("a");
        a.href = pngUrl;
        a.textContent = pngUrl;
        msg.appendChild(a);
        row.appendChild(msg);
        list.appendChild(row);
        desktop?.appendChild(list);
      }, MEDIA_URLS.png);

      await page.waitForSelector(
        '[data-testid="stream-desktop-chat-target"] .imtw-preview-image',
      );

      // Swap chat to mobile target (detaches desktop container via wrapper)
      await page.evaluate((gifUrl) => {
        document
          .querySelector('[data-testid="stream-desktop-chat-target"]')
          ?.replaceChildren();
        const mobile = document.querySelector(
          '[data-testid="stream-mobile-chat-target"]',
        );
        const list = document.createElement("div");
        list.setAttribute("data-chat-scroll-container", "");
        list.setAttribute("data-testid", "virtualization-list");
        const row = document.createElement("div");
        row.setAttribute("data-testid", "chat-message-container");
        const msg = document.createElement("div");
        msg.setAttribute("data-testid", "message-5");
        const a = document.createElement("a");
        a.href = gifUrl;
        a.textContent = gifUrl;
        msg.appendChild(a);
        row.appendChild(msg);
        list.appendChild(row);
        mobile?.appendChild(list);
      }, MEDIA_URLS.gif);

      await page.waitForSelector(
        '[data-testid="stream-mobile-chat-target"] .imtw-preview-image',
      );
    } finally {
      await page.close();
    }
  });
});
