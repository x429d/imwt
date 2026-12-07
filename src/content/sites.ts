export interface SiteChatConfig {
  id: string;
  hostMatches: (hostname: string) => boolean;
  chatContainerSelectors: readonly string[];
  messageSelector: string;
}

const TWITCH_CONFIG: SiteChatConfig = {
  id: "twitch",
  hostMatches: (hostname) =>
    hostname === "twitch.tv" || hostname.endsWith(".twitch.tv"),
  chatContainerSelectors: [
    ".chat-scrollable-area__message-container",
    ".seventv-chat-list",
    ".video-chat__message-list-wrapper",
    '[data-test-selector="video-chat-message-list-wrapper"]',
    '[class*="video-chat__message-list"]',
    '[role="log"].chat-list--default',
    '[data-a-target="chat-scroller"]',
    ".video-chat",
  ],
  messageSelector:
    '.chat-line__message, [data-a-target="chat-line-message"], .seventv-message, .vod-message, [data-test-selector="message-layout"], .video-chat__message, .video-chat__message-list-wrapper li, [class*="vod-message"]',
};

const KICK_CONFIG: SiteChatConfig = {
  id: "kick",
  hostMatches: (hostname) =>
    hostname === "kick.com" || hostname.endsWith(".kick.com"),
  chatContainerSelectors: [
    "#chatroom-messages",
    '[data-testid="chatroom-messages"]',
  ],
  messageSelector:
    '#chatroom-messages [data-index] > div, [data-testid="chatroom-messages"] [data-index] > div',
};

const WTV_CONFIG: SiteChatConfig = {
  id: "wtv",
  hostMatches: (hostname) => hostname === "w.tv" || hostname.endsWith(".w.tv"),
  chatContainerSelectors: [
    "[data-chat-scroll-container]",
    '[data-testid="virtualization-list"]',
  ],
  messageSelector:
    '[data-testid="chat-message-container"] [data-testid^="message-"]',
};

const VK_VIDEO_CONFIG: SiteChatConfig = {
  id: "vkvideo",
  hostMatches: (hostname) =>
    hostname === "vkvideo.ru" || hostname === "www.vkvideo.ru",
  chatContainerSelectors: ['[data-test-id="chatContainer"]'],
  messageSelector:
    '[data-test-id="ChatMessage:root"], [data-role="messageContainer"]',
};

const LIVE_VK_VIDEO_CONFIG: SiteChatConfig = {
  id: "live-vkvideo",
  hostMatches: (hostname) => hostname === "live.vkvideo.ru",
  chatContainerSelectors: ['[data-test-id="chatContainer"]'],
  messageSelector:
    '[data-test-id="ChatMessage:root"], [data-role="messageContainer"]',
};

const YOUTUBE_CONFIG: SiteChatConfig = {
  id: "youtube",
  hostMatches: (hostname) =>
    hostname === "youtube.com" || hostname.endsWith(".youtube.com"),
  chatContainerSelectors: [
    "yt-live-chat-item-list-renderer #items",
    "#chat #items",
  ],
  messageSelector:
    "yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer",
};

const SITE_CONFIGS: readonly SiteChatConfig[] = [
  TWITCH_CONFIG,
  KICK_CONFIG,
  WTV_CONFIG,
  VK_VIDEO_CONFIG,
  LIVE_VK_VIDEO_CONFIG,
  YOUTUBE_CONFIG,
];

export function getSiteChatConfig(hostname: string): SiteChatConfig | null {
  const normalized = hostname.toLowerCase();
  for (const config of SITE_CONFIGS) {
    if (config.hostMatches(normalized)) {
      return config;
    }
  }
  return null;
}

export function findChatContainer(
  config: SiteChatConfig,
  root: ParentNode = document,
): Element | null {
  for (const selector of config.chatContainerSelectors) {
    const el = root.querySelector(selector);
    if (el) {
      return el;
    }
  }
  return null;
}
