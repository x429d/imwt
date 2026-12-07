import { describe, expect, it } from "vitest";
import { findChatContainer, getSiteChatConfig } from "../src/content/sites";

describe("site chat configs", () => {
  it("resolves Twitch, Kick, w.tv, vkvideo.ru, live.vkvideo.ru, and YouTube configs by hostname", () => {
    expect(getSiteChatConfig("www.twitch.tv")?.id).toBe("twitch");
    expect(getSiteChatConfig("kick.com")?.id).toBe("kick");
    expect(getSiteChatConfig("www.kick.com")?.id).toBe("kick");
    expect(getSiteChatConfig("w.tv")?.id).toBe("wtv");
    expect(getSiteChatConfig("www.w.tv")?.id).toBe("wtv");
    expect(getSiteChatConfig("vkvideo.ru")?.id).toBe("vkvideo");
    expect(getSiteChatConfig("www.vkvideo.ru")?.id).toBe("vkvideo");
    expect(getSiteChatConfig("live.vkvideo.ru")?.id).toBe("live-vkvideo");
    expect(getSiteChatConfig("www.youtube.com")?.id).toBe("youtube");
    expect(getSiteChatConfig("youtube.com")?.id).toBe("youtube");
    expect(getSiteChatConfig("example.com")).toBeNull();
  });

  it("finds YouTube live chat #items container and excludes pinned banner links", () => {
    document.body.innerHTML = `
      <yt-live-chat-app>
        <yt-live-chat-banner-manager>
          <a href="https://cdn.example.com/banner.png">banner</a>
        </yt-live-chat-banner-manager>
        <yt-live-chat-item-list-renderer id="live-chat-item-list-panel">
          <div id="item-scroller">
            <div id="item-offset">
              <div id="items">
                <yt-live-chat-text-message-renderer id="msg-1">
                  <div id="content">
                    <span id="message">
                      <a href="https://www.youtube.com/redirect?event=live_chat&q=https%3A%2F%2Fcdn.example.com%2Fchat.png">chat</a>
                    </span>
                  </div>
                </yt-live-chat-text-message-renderer>
                <yt-live-chat-paid-message-renderer id="msg-2">
                  <div id="message">https://cdn.example.com/paid.png</div>
                </yt-live-chat-paid-message-renderer>
              </div>
            </div>
          </div>
        </yt-live-chat-item-list-renderer>
      </yt-live-chat-app>
    `;

    const config = getSiteChatConfig("www.youtube.com");
    expect(config).not.toBeNull();
    if (!config) return;

    const container = findChatContainer(config);
    expect(container?.id).toBe("items");
    const messages = container?.querySelectorAll(config.messageSelector);
    expect(messages).toHaveLength(2);
    expect(messages?.[0]?.id).toBe("msg-1");
    expect(messages?.[1]?.id).toBe("msg-2");
  });

  it("finds live.vkvideo.ru chat container and ignores pinned non-message links", () => {
    document.body.innerHTML = `
      <div data-test-id="chatContainer">
        <div id="chatPinned">
          <a href="https://cdn.example.com/pinned.png">pinned</a>
        </div>
        <div class="ChatBoxBase_root_k1P9S">
          <div data-test-id="ChatMessage:root" data-role="messageContainer">
            <span data-role="markup">
              <a href="https://cdn.example.com/chat.png">https://cdn.example.com/chat.png</a>
            </span>
          </div>
        </div>
      </div>
    `;

    const config = getSiteChatConfig("live.vkvideo.ru");
    expect(config).not.toBeNull();
    if (!config) return;

    const container = findChatContainer(config);
    expect(container?.getAttribute("data-test-id")).toBe("chatContainer");
    const messages = container?.querySelectorAll(config.messageSelector);
    expect(messages).toHaveLength(1);
    expect(messages?.[0]?.textContent).toContain("chat.png");
  });

  it("finds vkvideo.ru chat container and matches ChatMessage:root rows", () => {
    document.body.innerHTML = `
      <div data-test-id="chatContainer">
        <div class="ChatBoxBase-scss--module__root___kIW-p">
          <div data-test-id="ChatMessage:root" data-role="messageContainer">
            <span data-role="markup">
              <a href="https://cdn.example.com/pic.png">https://cdn.example.com/pic.png</a>
            </span>
          </div>
        </div>
      </div>
    `;

    const config = getSiteChatConfig("vkvideo.ru");
    expect(config).not.toBeNull();
    if (!config) return;

    const container = findChatContainer(config);
    expect(container?.getAttribute("data-test-id")).toBe("chatContainer");
    const messages = container?.querySelectorAll(config.messageSelector);
    expect(messages).toHaveLength(1);
  });

  it("finds w.tv scroll container and matches chat message blocks", () => {
    document.body.innerHTML = `
      <div data-testid="stream-desktop-chat-target">
        <div class="u-virtualization-list" data-testid="virtualization-list" data-chat-scroll-container="">
          <div class="u-virtualization-list__wrapper" data-testid="virtualization-list-wrapper">
            <div class="u-virtualization-item" data-testid="virtualization-item">
              <div data-testid="chat-message-container">
                <time data-testid="chat-message-time">01:32</time>
                <div class="flex min-w-0 flex-1 flex-col gap-1">
                  <div data-testid="message-0">
                    <a href="/dolgonosik_">dolgonosik_:</a>
                    <a href="https://i.ibb.co/demo.png">https://i.ibb.co/demo.png</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const config = getSiteChatConfig("w.tv");
    expect(config).not.toBeNull();
    if (!config) return;

    const container = findChatContainer(config);
    expect(container?.getAttribute("data-testid")).toBe("virtualization-list");
    const messages = container?.querySelectorAll(config.messageSelector);
    expect(messages).toHaveLength(1);
    expect(messages?.[0]?.getAttribute("data-testid")).toBe("message-0");
  });

  it("finds Kick chatroom container and matches Kick message rows", () => {
    document.body.innerHTML = `
      <div id="channel-chatroom">
        <div id="chatroom-messages" data-testid="chatroom-messages">
          <div>
            <div data-index="0">
              <div class="group/message">
                <div><span>user</span>: <a href="https://cdn.example.com/a.png">pic</a></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const config = getSiteChatConfig("kick.com");
    expect(config).not.toBeNull();
    if (!config) return;

    const container = findChatContainer(config);
    expect(container?.id).toBe("chatroom-messages");
    const messages = container?.querySelectorAll(config.messageSelector);
    expect(messages).toHaveLength(1);
  });
});
