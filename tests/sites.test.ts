import { describe, expect, it } from "vitest";
import { findChatContainer, getSiteChatConfig } from "../src/content/sites";

describe("site chat configs", () => {
  it("resolves Twitch and Kick configs by hostname", () => {
    expect(getSiteChatConfig("www.twitch.tv")?.id).toBe("twitch");
    expect(getSiteChatConfig("kick.com")?.id).toBe("kick");
    expect(getSiteChatConfig("www.kick.com")?.id).toBe("kick");
    expect(getSiteChatConfig("example.com")).toBeNull();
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
