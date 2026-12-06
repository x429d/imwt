# imtw — Twitch Chat Image Preview

Manifest V3 browser extension for Chromium / Helium that renders safe inline image previews for direct `https://` links posted in Twitch chat (Live, VODs, and 7TV).

![imtw preview](docs/store/screenshot-1-chat-preview.jpg)

## Features

- **Inline image previews** for direct `https://` image URLs (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.avif`) and `pbs.twimg.com/media/*?format=...`.
- **Fit to chat width** by default (`fitChatWidth: true`), or configurable `maxWidthPx` / `maxHeightPx` (`80–800px`).
- **Hide raw links** (`hideLinks: true` by default) with hover action buttons to reveal or copy the original URL, plus automatic link restoration if an image fails to load.
- **Lightbox viewer** on click with an "Open original" link (close via backdrop click or `Escape`).
- **Live & VOD support** including 7TV chat containers and SPA navigation.
- **Memory & performance safeguards:** max 4 previews per message, FIFO cap of 40 active previews in chat, `requestAnimationFrame` mutation batching, and skipping hidden tabs.
- **Privacy-first:** `https:` only, `referrerPolicy="no-referrer"`, no `innerHTML`, no backend proxy, and zero telemetry ([Privacy Policy](docs/PRIVACY.md)).

## Installation

### From GitHub Releases

1. Download the latest `.crx` (or build `.zip` via `make package`) from [GitHub Releases](https://github.com/x429d/imwt/releases).
2. Open `chrome://extensions` in Helium / Chromium, enable **Developer mode**, and load the extension.

### From Source

```bash
pnpm install --frozen-lockfile
make build
```
Then open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the generated `dist/` folder.

## Development

All quality gates run through `Makefile`:

```bash
make fmt        # Format with Biome
make lint       # Lint with Biome
make typecheck  # TypeScript check (app + node configs)
make test       # Run Vitest + jsdom suite
make build      # Two-pass Vite build (popup + IIFE content script)
make check      # Full CI gate (biome ci + typecheck + test + build)
make package    # Build dist/ and create imtw-v<version>.zip
```

## Architecture

- `src/core/` — pure TypeScript domain logic (URL parser, settings validation); no DOM or browser APIs.
- `src/shared/` — `chrome.storage.sync` wrapper with safe fallback to defaults.
- `src/content/` — Twitch chat observer, DOM preview renderer, and lightbox.
- `src/popup/` — extension popup settings UI.
- `public/` — MV3 `manifest.json`, `content.css`, and extension icons.

See [docs/SPEC.md](docs/SPEC.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full details.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

[MIT](LICENSE)
