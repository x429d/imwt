<div align="center">
  <img src="public/icons/icon128.png" alt="imtw icon" width="88" height="88" />
  <h1>imtw — Stream Chat Image Preview</h1>
  <p><strong>Manifest V3 browser extension for Chrome and Firefox that renders safe inline image and MP4 previews for direct <code>https://</code> links in Twitch, Kick, YouTube Live, VK Video, VK Video Live, and w.tv chats.</strong></p>

  <p>
    <a href="https://chromewebstore.google.com/detail/nmejfefplifkogakkpbegecbgkhkfehl"><img src="https://img.shields.io/chrome-web-store/v/nmejfefplifkogakkpbegecbgkhkfehl?label=Chrome%20Web%20Store&color=4285f4&style=flat-square" alt="Chrome Web Store" /></a>
    <a href="https://addons.mozilla.org/firefox/addon/imtw-stream-chat-image-preview/"><img src="https://img.shields.io/amo/v/imtw-stream-chat-image-preview?label=Firefox%20Add-ons&color=ff7139&style=flat-square" alt="Firefox Add-ons" /></a>
    <a href="https://github.com/x429d/imwt/releases"><img src="https://img.shields.io/github/v/release/x429d/imwt?color=9146ff&style=flat-square" alt="Release" /></a>
    <a href="https://github.com/x429d/imwt/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/x429d/imwt/ci.yml?branch=main&style=flat-square" alt="CI" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/x429d/imwt?style=flat-square" alt="License: MIT" /></a>
    <img src="https://img.shields.io/badge/Manifest-V3-9146ff?style=flat-square" alt="Manifest V3" />
    <img src="https://img.shields.io/badge/TypeScript-7.0-3178c6?style=flat-square" alt="TypeScript" />
  </p>
</div>

---

![imtw chat preview](docs/store/screenshot-1-chat-preview.jpg)

## Features

- **Multi-platform chat support:** Twitch (Live & VOD), Kick (Live, Popout & VOD), YouTube Live (`live_chat` & `live_chat_replay`, including `youtube.com/redirect` unwrapping), VK Video (`vkvideo.ru`), VK Video Live (`live.vkvideo.ru`), and `w.tv`.
- **Inline image & video previews** for direct `https://` image (`.png`, `.jpg`, `.jpeg`, `.jfif`, `.webp`, `.gif`, `.avif`), video (`.mp4`) URLs, and `pbs.twimg.com/media/*?format=...`.
- **Fit to chat width** by default (`fitChatWidth: true`), or configurable `maxWidthPx` / `maxHeightPx` (`80–800px`).
- **Hide raw links** (`hideLinks: true` by default) with hover action buttons to reveal or copy the original URL, plus automatic link restoration if media fails to load.
- **Lightbox viewer** on click (with playback controls for `.mp4` and an "Open original" link; close via backdrop click or `Escape`).
- **Live SPA & layout resilience:** handles SPA navigation, two-pass chat hydration, and container re-attachment automatically.
- **Memory & performance safeguards:** max 4 previews per message, FIFO cap of 40 active previews in chat, `requestAnimationFrame` mutation batching, and skipping hidden tabs.
- **Privacy-first:** `https:` only, `referrerPolicy="no-referrer"`, no `innerHTML`, no backend proxy, and zero telemetry ([Privacy Policy](docs/PRIVACY.md)).

## Screenshots

|                  Lightbox Viewer                  |                  Popup Settings                   |
| :-----------------------------------------------: | :-----------------------------------------------: |
| ![Lightbox](docs/store/screenshot-2-lightbox.jpg) | ![Settings](docs/store/screenshot-3-settings.jpg) |

![Supported platforms](docs/store/screenshot-4-platforms.jpg)

## Installation

### Chrome (Chrome Web Store — Recommended)

Install directly from the [Chrome Web Store](https://chromewebstore.google.com/detail/nmejfefplifkogakkpbegecbgkhkfehl).

### Firefox (Firefox Add-ons — Recommended)

Install from [Firefox Add-ons (AMO)](https://addons.mozilla.org/firefox/addon/imtw-stream-chat-image-preview/) _(currently awaiting review)_.

### From GitHub Releases

Download the latest release archive from [GitHub Releases](https://github.com/x429d/imwt/releases):

- **Chrome:** download `imtw-v<version>.zip`, extract it, open `chrome://extensions`, enable **Developer mode**, and click **Load unpacked**.
- **Firefox:** download `imtw-firefox-v<version>.zip`, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on...**, and select the `.zip` file.

### From Source

```bash
pnpm install --frozen-lockfile
make build          # Chrome build -> dist/
make build-firefox  # Firefox build -> dist-firefox/
```

- **Chrome:** open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `dist/`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on...**, and select `dist-firefox/manifest.json`.

## Development

All quality gates run through `Makefile`:

```bash
make fmt              # Format with Biome
make lint             # Lint with Biome
make typecheck        # TypeScript check (app + node + e2e configs)
make test             # Run Vitest + jsdom suite
make e2e              # Build dist/ and run Chrome/Chromium E2E suite
make e2e-firefox      # Build dist-firefox/ and run Firefox E2E suite
make build            # Two-pass Vite build (popup + IIFE content script)
make build-firefox    # Build Firefox MV3 bundle in dist-firefox/
make check            # Full CI gate (biome ci + typecheck + test + build)
make package          # Build dist/ and create imtw-v<version>.zip (Chrome)
make package-firefox  # Build dist-firefox/ and create imtw-firefox-v<version>.zip (Firefox)
```

## Architecture

- `src/core/` — pure TypeScript domain logic (URL parser, settings validation); no DOM or browser APIs.
- `src/shared/` — `chrome.storage.sync` wrapper and `chrome.i18n` helper with safe defaults.
- `src/content/` — multi-platform site config, chat observer, DOM preview renderer, and lightbox.
- `src/popup/` — extension popup settings UI.
- `public/` — MV3 `manifest.json`, `content.css`, `_locales/`, and extension icons.

See [docs/SPEC.md](docs/SPEC.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full details.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

[MIT](LICENSE)
