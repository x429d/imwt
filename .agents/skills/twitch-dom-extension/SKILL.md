---

name: twitch-dom-extension
description: "Safely modify Twitch chat selectors, DOM preview rendering, CSP styles, or MV3 manifest."
---

# Twitch DOM & MV3 Extension

## Trigger

Use when touching `src/content/`, `public/manifest.json`, `public/content.css`, or `vite.content.config.ts`.

## Steps

1. Read `docs/knowledge/gotchas.md` before changing DOM selectors, CSS injection, or Vite configs.
2. Build DOM nodes with `document.createElement` only; never use `innerHTML` with message or URL data.
3. Keep `noreferrer` (`referrerPolicy = "no-referrer"`), `loading = "lazy"`, and `data-imtw-processed` idempotency intact.
4. Keep `public/content.css` declared in `public/manifest.json` so Twitch CSP cannot block extension styles.

## Verification Checklist

- [ ] `tests/renderer.test.ts` covers DOM changes
- [ ] `make check` passes with exit code `0`
- [ ] `dist/content.js` is self-contained (IIFE, no chunk imports)
