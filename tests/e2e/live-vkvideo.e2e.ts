import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type ExtensionBrowserSession,
  launchExtensionBrowser,
  MEDIA_URLS,
  mountSitePage,
} from "./helpers";

const LIVE_VK_VIDEO_HTML = `<!doctype html>
<html>
  <body>
    <div class="ChannelPage_chat_ase6R">
      <div class="StreamChatToggler_root_nA_xb">
        <div class="StreamChatToggler_chatWrapper_pbM_N">
          <div class="ChannelChat_chat_gN9jM" data-test-id="chatContainer">
            <div class="Chat_chat_qowDH">
              <div class="ChatPinned_root_nzxTI" id="chatPinned">
                <a id="pinned-link" href="${MEDIA_URLS.png}">${MEDIA_URLS.png}</a>
              </div>
              <div class="ChatBoxBase_wrapper_Igby8">
                <div
                  class="ChatBoxBase_root_k1P9S textSizeNormal ChatBoxBase_withScrollbar_e_fo2"
                  style="height: 500px; overflow-y: auto;"
                >
                  <div id="live-vk-msg-list">
                    <div
                      class="ChatMessage_root_UHMEJ MessagesList_message_mHGaj"
                      data-test-id="ChatMessage:root"
                      data-role="messageContainer"
                      data-message-id="738459777"
                    >
                      <div class="ChatMessage_message_r1jzC">
                        <div class="ChatMessage_publishTime_EzWt_">09:45</div>
                        <div data-role="messageMainContent">
                          <div class="ChatMessageAuthorPanel_author_qc2nK" data-role="messageAuthor" data-test-id="ChatMessage:author">
                            <span>ChatBot:</span>
                          </div>
                          <span class="BlockRenderer_markup_Wtipg" data-role="markup">
                            <a id="live-vk-img-link" href="${MEDIA_URLS.png}" target="_blank" rel="noopener noreferrer">${MEDIA_URLS.png}</a>
                          </span>
                        </div>
                      </div>
                    </div>
                    <div
                      class="ChatMessage_root_UHMEJ MessagesList_message_mHGaj"
                      data-test-id="ChatMessage:root"
                      data-role="messageContainer"
                      data-message-id="738459778"
                    >
                      <div class="ChatMessage_message_r1jzC">
                        <div data-role="messageMainContent">
                          <span class="BlockRenderer_markup_Wtipg" data-role="markup">
                            clip ${MEDIA_URLS.mp4}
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
      </div>
    </div>
  </body>
</html>`;

describe("VK Video Live (live.vkvideo.ru) E2E in Helium", () => {
  let session: ExtensionBrowserSession;

  beforeAll(async () => {
    session = await launchExtensionBrowser();
  });

  afterAll(async () => {
    await session?.close();
  });

  it("renders previews, keeps pinned links untouched, hides chat links, opens lightbox, and handles mutations", async () => {
    const page = await mountSitePage(
      session.context,
      "https://live.vkvideo.ru/cmeptb_maiiiuha",
      LIVE_VK_VIDEO_HTML,
    );

    try {
      await page.waitForSelector(
        '[data-message-id="738459777"] .imtw-preview-image',
      );
      await page.waitForSelector(
        '[data-message-id="738459778"] .imtw-preview-video',
      );

      // Pinned link outside ChatMessage:root must remain untouched
      expect(await page.locator("#chatPinned .imtw-preview-list").count()).toBe(
        0,
      );
      expect(
        await page
          .locator("#pinned-link")
          .evaluate((el) => getComputedStyle(el).display),
      ).not.toBe("none");

      const linkDisplay = await page
        .locator("#live-vk-img-link")
        .evaluate((el) => getComputedStyle(el).display);
      expect(linkDisplay).toBe("none");

      const loaded = await page
        .locator('[data-message-id="738459777"] img.imtw-preview-image')
        .evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        );
      expect(loaded).toBe(true);

      // Hover stage, reveal link, copy URL
      await page
        .locator('[data-message-id="738459777"] .imtw-preview-stage')
        .hover();
      await page
        .locator('[data-message-id="738459777"] button.imtw-link-toggle')
        .click();
      await page.waitForSelector(
        '[data-message-id="738459777"] .imtw-revealed-links:not([hidden])',
      );
      await page
        .locator('[data-message-id="738459777"] button.imtw-link-copy')
        .click();
      await page.waitForSelector(
        '[data-message-id="738459777"] button.imtw-link-copy--copied',
      );
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        MEDIA_URLS.png,
      );

      // Lightbox open & Escape close
      await page
        .locator('[data-message-id="738459777"] button.imtw-preview-button')
        .click();
      await page.waitForSelector("#imtw-lightbox img.imtw-lightbox-image");
      await page.keyboard.press("Escape");
      expect(await page.locator("#imtw-lightbox").count()).toBe(0);

      // Dynamic message with broken image restores plain-text URL
      await page.evaluate((brokenUrl) => {
        const list = document.getElementById("live-vk-msg-list");
        const msg = document.createElement("div");
        msg.setAttribute("data-test-id", "ChatMessage:root");
        msg.setAttribute("data-role", "messageContainer");
        msg.setAttribute("data-message-id", "738459779");
        const markup = document.createElement("span");
        markup.setAttribute("data-role", "markup");
        markup.textContent = `глянь ${brokenUrl}`;
        msg.appendChild(markup);
        list?.appendChild(msg);
      }, MEDIA_URLS.brokenPng);

      await page.waitForFunction(() => {
        const msg = document.querySelector('[data-message-id="738459779"]');
        return (
          msg?.getAttribute("data-imtw-processed") === "1" &&
          msg.querySelector(".imtw-preview-list") === null &&
          msg.querySelector(".imtw-link-hidden") === null
        );
      });
      expect(
        await page.locator('[data-message-id="738459779"]').textContent(),
      ).toContain(MEDIA_URLS.brokenPng);
    } finally {
      await page.close();
    }
  });

  it("works on live.vkvideo.ru recording replay pages and chat toggler remounts", async () => {
    const page = await mountSitePage(
      session.context,
      "https://live.vkvideo.ru/cmeptb_maiiiuha/record/89439d5e-815a-4c2a-830f-ca301ef9fe7e",
      LIVE_VK_VIDEO_HTML,
    );

    try {
      await page.waitForSelector(
        '[data-message-id="738459777"] img.imtw-preview-image',
      );

      // Simulate collapsing & reopening chat drawer via StreamChatToggler wrapper
      await page.evaluate((gifUrl) => {
        const wrapper = document.querySelector(".StreamChatToggler_root_nA_xb");
        wrapper?.replaceChildren();
        const chatContainer = document.createElement("div");
        chatContainer.setAttribute("data-test-id", "chatContainer");
        const msg = document.createElement("div");
        msg.setAttribute("data-test-id", "ChatMessage:root");
        msg.setAttribute("data-role", "messageContainer");
        msg.setAttribute("data-message-id", "738459900");
        const a = document.createElement("a");
        a.href = gifUrl;
        a.textContent = gifUrl;
        msg.appendChild(a);
        chatContainer.appendChild(msg);
        wrapper?.appendChild(chatContainer);
      }, MEDIA_URLS.gif);

      await page.waitForSelector(
        '[data-message-id="738459900"] img.imtw-preview-image',
      );
    } finally {
      await page.close();
    }
  });
});
