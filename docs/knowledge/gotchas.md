# Подводные камни (Gotchas)

## MV3 и Vite

- **IIFE для content script:** Если собирать `content` и `popup` в одном запуске Vite, Rollup выносит `shared/storage.ts` в `dist/chunks/*.js` и вставляет `import ...` в `content.js`. Chromium MV3 загружает `content_scripts` как классические скрипты и падает с `SyntaxError: Cannot use import statement outside a module`. Держите `vite.content.config.ts` отдельным IIFE-проходом.
- **CSS и CSP Twitch:** Импорт `.css` внутрь однофайлового IIFE в Vite инлайнит стили через `<style>`, что может блокироваться `style-src` CSP на Twitch. Храните `public/content.css` и подключайте его через `"css": ["content.css"]` в `public/manifest.json` — такие стили применяются браузером в обход CSP страницы.

## DOM чата Twitch

- Сообщения маркируются атрибутом `data-imtw-processed="1"`, чтобы `MutationObserver` и повторные сканы не плодили дубликаты превью.
- Кнопка-превью сбрасывает стили через `all: unset`, так как глобальные стили Twitch и 7TV агрессивно стилизуют `<button>`.
